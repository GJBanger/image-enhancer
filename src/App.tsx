import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'

import { TaskDiagnosticsPanel } from './components/TaskDiagnosticsPanel'

import {
  ExportHistoryPanel,
  type ExportHistoryItem,
} from './components/ExportHistoryPanel'

import {
  appConfig,
  maxImagePixels,
} from './config/appConfig'

import {
  normalizeInputImage,
  supportedInputAccept,
  supportedInputFormatsText,
} from './processing/normalizeInputImage'

import { ImageEnhancementApi } from './api/ImageEnhancementApi'

import type {
  AdjustmentSettings,
  OutputFormat,
  TaskStatus,
} from './api/types'

import { ProjectRequirementsPanel } from './components/ProjectRequirementsPanel'
import { BrowserSupportPanel } from './components/BrowserSupportPanel'
import { getBrowserSupportReport } from './utils/browserSupport'
import { ImageAnalysisPanel } from './components/ImageAnalysisPanel'
import { ImagePreview } from './components/ImagePreview'

import {
  extractImageFeatures,
  type ImageFeatures,
} from './processing/extractImageFeatures'

import { predictEnhancementSettings } from './ml/autoEnhance'

import './App.css'

const enhancementApi = new ImageEnhancementApi()
const exportHistoryStorageKey = 'image-enhancer-export-history'

type ImageInfo = {
  width: number
  height: number
  megapixels: number
}

type LastExportInfo = {
  fileName: string
  format: OutputFormat
  sizeBytes: number
  durationMs: number
}

function readImageInfo(file: File): Promise<ImageInfo> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      const width = image.naturalWidth
      const height = image.naturalHeight
      const pixels = width * height

      URL.revokeObjectURL(url)

      resolve({
        width,
        height,
        megapixels: pixels / 1_000_000,
      })
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)

      reject(
        new Error('Не удалось прочитать изображение.'),
      )
    }

    image.src = url
  })
}

function createResultName(
  fileName: string,
  format: OutputFormat,
) {
  const nameWithoutExtension = fileName.replace(
    /\.[^/.]+$/,
    '',
  )

  const extension =
    format === 'jpeg' ? 'jpg' : 'png'

  return `${nameWithoutExtension}-enhanced.${extension}`
}

function formatBytes(bytes: number): string {
  const megabytes = bytes / 1024 / 1024

  if (megabytes >= 1) {
    return `${megabytes.toFixed(2)} МБ`
  }

  const kilobytes = bytes / 1024

  return `${kilobytes.toFixed(1)} КБ`
}

function formatDuration(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(2)} с`
}

function loadExportHistory(): ExportHistoryItem[] {
  try {
    const rawHistory = localStorage.getItem(
      exportHistoryStorageKey,
    )

    if (!rawHistory) {
      return []
    }

    const parsedHistory = JSON.parse(rawHistory)

    if (!Array.isArray(parsedHistory)) {
      return []
    }

    return parsedHistory.slice(0, 10)
  } catch {
    return []
  }
}

function saveExportHistory(
  history: ExportHistoryItem[],
): void {
  try {
    localStorage.setItem(
      exportHistoryStorageKey,
      JSON.stringify(history),
    )
  } catch {

  }
}

function App() {
  const browserSupport = useMemo(
    () => getBrowserSupportReport(),
    [],
  )
  const [imageFeatures, setImageFeatures] = useState<ImageFeatures | null>(null)
  const [
    suggestedSettings,
    setSuggestedSettings,
  ] = useState<AdjustmentSettings | null>(null)
  const [isDragActive, setIsDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png')
  const [lastExportInfo, setLastExportInfo] = useState<LastExportInfo | null>(null)
  const [exportHistory, setExportHistory] = useState<ExportHistoryItem[]>(() => loadExportHistory())
  const [jpegQuality, setJpegQuality] = useState(90)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const analysisVersionRef = useRef(0)
  const [file, setFile] = useState<File | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null)
  const [error, setError] = useState('')
  const [inputNotice, setInputNotice] = useState('')
  const [isChecking, setIsChecking] = useState(false)
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(100)
  const [saturation, setSaturation] = useState(100)
  const [taskStatus, setTaskStatus] = useState<TaskStatus | null>(null)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const isProcessing = activeTaskId !== null
  const selectedImageLabel = imageInfo ? `${imageInfo.width} × ${imageInfo.height} · ${imageInfo.megapixels.toFixed(2,)} Мп` : null
  useEffect(() => {
    if (!file) {
      setImageUrl('')
      return
    }

    const url = URL.createObjectURL(file)
    setImageUrl(url)

    return () => {
      URL.revokeObjectURL(url)
    }
  }, [file])

  useEffect(() => {
    const unsubscribe = enhancementApi.subscribe(
      (status) => {
        setTaskStatus(status)
      },
    )

    return unsubscribe
  }, [])

  useEffect(() => {
    saveExportHistory(exportHistory)
  }, [exportHistory])

  function resetAdjustments() {
    setBrightness(100)
    setContrast(100)
    setSaturation(100)
  }
  function applySuggestedSettings() {
    if (!suggestedSettings) {
      return
    }
    setBrightness(suggestedSettings.brightness)
    setContrast(suggestedSettings.contrast)
    setSaturation(suggestedSettings.saturation)
  }

  async function analyzeImage(fileToAnalyze: File) {
    const version = analysisVersionRef.current + 1

    analysisVersionRef.current = version

    setIsAnalyzing(true)

    try {
      const features =
        await extractImageFeatures(fileToAnalyze)

      if (analysisVersionRef.current !== version) {
        return
      }

      const suggested =
        await predictEnhancementSettings(features)

      setImageFeatures(features)
      setSuggestedSettings(suggested)
    } catch (caughtError) {
      if (analysisVersionRef.current !== version) {
        return
      }

      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'Не удалось выполнить анализ изображения.'

      setError(message)
    } finally {
      if (analysisVersionRef.current === version) {
        setIsAnalyzing(false)
      }
    }
  }

  async function processSelectedFile(
    selectedFile: File,
  ) {
    if (
      isChecking ||
      isProcessing ||
      !browserSupport.canUseApp
    ) {
      return
    }

    setError('')
    setLastExportInfo(null)
    setInputNotice('')
    setFile(null)
    setImageInfo(null)
    setImageFeatures(null)
    setSuggestedSettings(null)
    setTaskStatus(null)
    setIsChecking(true)
    setIsDragActive(false)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

    try {
      const normalized =
        await normalizeInputImage(selectedFile)

      const readableFile = normalized.file

      if (normalized.message) {
        setInputNotice(normalized.message)
      }

      const info = await readImageInfo(readableFile)
      const pixels = info.width * info.height

      if (pixels > maxImagePixels) {
        setError(
          `Изображение имеет ${info.megapixels.toFixed(
            2,
          )} Мп. Допустимо не более ${appConfig.maxImageMegapixels} Мп.`,
        )

        return
      }

      resetAdjustments()
      setImageInfo(info)
      setFile(readableFile)

      void analyzeImage(readableFile)
    } catch {
      setError(
        'Файл повреждён или не является поддерживаемым изображением.',
      )
    } finally {
      setIsChecking(false)
    }
  }

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const selectedFile = event.target.files?.[0]

    if (!selectedFile) {
      return
    }

    void processSelectedFile(selectedFile)
  }

  function handleDragEnter(
    event: DragEvent<HTMLDivElement>,
  ) {
    event.preventDefault()

    if (
      isChecking ||
      isProcessing ||
      !browserSupport.canUseApp
    ) {
      return
    }

    setIsDragActive(true)
  }

  function handleDragOver(
    event: DragEvent<HTMLDivElement>,
  ) {
    event.preventDefault()

    if (
      isChecking ||
      isProcessing ||
      !browserSupport.canUseApp
    ) {
      return
    }

    event.dataTransfer.dropEffect = 'copy'
    setIsDragActive(true)
  }

  function handleDragLeave(
    event: DragEvent<HTMLDivElement>,
  ) {
    event.preventDefault()
    setIsDragActive(false)
  }

  function handleDrop(
    event: DragEvent<HTMLDivElement>,
  ) {
    event.preventDefault()
    setIsDragActive(false)

    if (
      isChecking ||
      isProcessing ||
      !browserSupport.canUseApp
    ) {
      return
    }

    const selectedFile =
      event.dataTransfer.files?.[0]

    if (!selectedFile) {
      return
    }

    void processSelectedFile(selectedFile)
  }

  function clearExportHistory() {
    setExportHistory([])
    saveExportHistory([])
  }

  async function downloadResult() {
    if (!file) {
      return
    }

    setError('')
    setTaskStatus(null)
    const startedAt = performance.now()

    const taskId = enhancementApi.createTask(
      file,
      {
        brightness,
        contrast,
        saturation,
      },
      {
        format: outputFormat,
        quality: jpegQuality / 100,
      },
    )

    setActiveTaskId(taskId)

    try {
      const resultBlob =
        await enhancementApi.getResult(taskId)

      const durationMs =
        performance.now() - startedAt

      const resultFileName = createResultName(
        file.name,
        outputFormat,
      )

      const exportInfo: LastExportInfo = {
        fileName: resultFileName,
        format: outputFormat,
        sizeBytes: resultBlob.size,
        durationMs,
      }

      setLastExportInfo(exportInfo)

      setExportHistory((currentHistory) => [
        {
          id: crypto.randomUUID(),
          ...exportInfo,
          createdAt: new Date().toLocaleString(),
        },
        ...currentHistory,
      ].slice(0, 10))

      const resultUrl =
        URL.createObjectURL(resultBlob)

      const link = document.createElement('a')

      link.href = resultUrl
      link.download = resultFileName
      document.body.appendChild(link)
      link.click()
      link.remove()

      setTimeout(() => {
        URL.revokeObjectURL(resultUrl)
      }, 0)
    } catch (caughtError) {
      const status =
        enhancementApi.getTaskStatus(taskId)

      if (status.state === 'cancelled') {
        return
      }

      if (caughtError instanceof Error) {
        setError(caughtError.message)
      } else {
        setError('Произошла неизвестная ошибка.')
      }
    } finally {
      setActiveTaskId(null)
    }
  }

  function cancelProcessing() {
    if (!activeTaskId) {
      return
    }

    enhancementApi.cancelTask(activeTaskId)
  }

  return (
    <main className="app">
      <header className="header">
        <h1>Улучшение изображений</h1>

        <p>
          Загрузите изображение, чтобы начать обработку.
        </p>
      </header>

      <BrowserSupportPanel report={browserSupport} />
      <ProjectRequirementsPanel
        browserSupported={browserSupport.canUseApp}
        hasSelectedImage={imageInfo !== null}
        selectedImageLabel={selectedImageLabel}
      />

      <section
        className={`upload-card drop-zone ${isDragActive ? 'drop-zone-active' : ''
          } ${!browserSupport.canUseApp
            ? 'drop-zone-disabled'
            : ''
          }`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <label
          className={`file-button ${isChecking ||
            isProcessing ||
            !browserSupport.canUseApp
            ? 'file-button-disabled'
            : ''
            }`}
        >
          {!browserSupport.canUseApp
            ? 'Браузер не поддерживается'
            : isChecking
              ? 'Проверка изображения...'
              : isProcessing
                ? 'Выполняется обработка...'
                : 'Выбрать изображение'}

          <input
            ref={fileInputRef}
            type="file"
            accept={supportedInputAccept}
            disabled={
              isChecking ||
              isProcessing ||
              !browserSupport.canUseApp
            }
            onChange={handleFileChange}
          />
        </label>

        <p className="hint">
          Поддерживаемые форматы:{' '}
          {supportedInputFormatsText}. Разрешение — до{' '}
          {appConfig.maxImageMegapixels} Мп.
        </p>
        <p className="drop-hint">
          Также можно перетащить файл в эту область.
        </p>
        {error && <p className="error">{error}</p>}

        {inputNotice && (
          <p className="notice">
            {inputNotice}
          </p>
        )}
      </section>

      <ExportHistoryPanel
        items={exportHistory}
        onClear={clearExportHistory}
      />

      {file && imageUrl && imageInfo && (
        <section className="preview-card">
          <div className="preview-header">
            <div>
              <h2>Предпросмотр</h2>

              <p>{file.name}</p>

              <p className="image-info">
                {imageInfo.width} × {imageInfo.height}
                {' · '}
                {imageInfo.megapixels.toFixed(2)} Мп
              </p>
            </div>

            <span>
              {(file.size / 1024 / 1024).toFixed(2)} МБ
            </span>
          </div>

          <div className="image-container">
            <div className="comparison-grid">
              <ImagePreview
                label="До"
                imageUrl={imageUrl}
                sourceWidth={imageInfo.width}
                sourceHeight={imageInfo.height}
                settings={{
                  brightness: 100,
                  contrast: 100,
                  saturation: 100,
                }}
                applyEnhancement={false}
              />

              <ImagePreview
                label="После"
                imageUrl={imageUrl}
                sourceWidth={imageInfo.width}
                sourceHeight={imageInfo.height}
                settings={{
                  brightness,
                  contrast,
                  saturation,
                }}
                applyEnhancement={true}
              />
            </div>
          </div>
          <ImageAnalysisPanel
            features={imageFeatures}
            suggestedSettings={suggestedSettings}
            isAnalyzing={isAnalyzing}
            disabled={isProcessing}
            onApplySuggested={applySuggestedSettings}
          />
          <div className="controls">
            <div className="controls-header">
              <div>
                <h2>Настройки изображения</h2>

                <p>
                  Измените параметры вручную или примените
                  автоматическую рекомендацию.
                </p>
              </div>

              <div className="controls-actions">
                <button
                  className="auto-button"
                  type="button"
                  disabled={
                    isProcessing ||
                    isAnalyzing ||
                    !suggestedSettings
                  }
                  onClick={applySuggestedSettings}
                >
                  Автоулучшение
                </button>

                <button
                  className="reset-button"
                  type="button"
                  disabled={isProcessing}
                  onClick={resetAdjustments}
                >
                  Сбросить
                </button>
              </div>
            </div>

            <div className="control">
              <div className="control-header">
                <label htmlFor="brightness">
                  Яркость
                </label>

                <span>{brightness}%</span>
              </div>

              <input
                id="brightness"
                type="range"
                min="50"
                max="150"
                value={brightness}
                disabled={isProcessing}
                onChange={(event) => {
                  setBrightness(
                    Number(event.target.value),
                  )
                }}
              />
            </div>

            <div className="control">
              <div className="control-header">
                <label htmlFor="contrast">
                  Контрастность
                </label>

                <span>{contrast}%</span>
              </div>

              <input
                id="contrast"
                type="range"
                min="50"
                max="150"
                value={contrast}
                disabled={isProcessing}
                onChange={(event) => {
                  setContrast(
                    Number(event.target.value),
                  )
                }}
              />
            </div>

            <div className="control">
              <div className="control-header">
                <label htmlFor="saturation">
                  Насыщенность
                </label>

                <span>{saturation}%</span>
              </div>

              <input
                id="saturation"
                type="range"
                min="0"
                max="200"
                value={saturation}
                disabled={isProcessing}
                onChange={(event) => {
                  setSaturation(
                    Number(event.target.value),
                  )
                }}
              />
            </div>
          </div>

          <div className="export-panel">
            <div className="export-header">
              <h2>Экспорт результата</h2>

              <p>
                Выберите формат готового изображения.
              </p>
            </div>

            <div className="format-options">
              <label>
                <input
                  type="radio"
                  name="output-format"
                  value="png"
                  checked={outputFormat === 'png'}
                  disabled={isProcessing}
                  onChange={() => {
                    setOutputFormat('png')
                  }}
                />

                <span>PNG</span>
              </label>

              <label>
                <input
                  type="radio"
                  name="output-format"
                  value="jpeg"
                  checked={outputFormat === 'jpeg'}
                  disabled={isProcessing}
                  onChange={() => {
                    setOutputFormat('jpeg')
                  }}
                />

                <span>JPG</span>
              </label>
            </div>

            {outputFormat === 'jpeg' && (
              <div className="control export-quality">
                <div className="control-header">
                  <label htmlFor="jpeg-quality">
                    Качество JPG
                  </label>

                  <span>{jpegQuality}%</span>
                </div>

                <input
                  id="jpeg-quality"
                  type="range"
                  min="50"
                  max="100"
                  value={jpegQuality}
                  disabled={isProcessing}
                  onChange={(event) => {
                    setJpegQuality(
                      Number(event.target.value),
                    )
                  }}
                />
              </div>
            )}
          </div>

          {lastExportInfo && (
            <div className="export-stats-panel">
              <div className="export-stats-header">
                <h2>Последний экспорт</h2>

                <span
                  className={
                    lastExportInfo.durationMs <= 30_000
                      ? 'export-status-ok'
                      : 'export-status-warning'
                  }
                >
                  {lastExportInfo.durationMs <= 30_000
                    ? 'В пределах лимита'
                    : 'Превышен лимит 30 с'}
                </span>
              </div>

              <div className="export-stats-grid">
                <div>
                  <span>Файл</span>
                  <strong>{lastExportInfo.fileName}</strong>
                </div>

                <div>
                  <span>Формат</span>
                  <strong>
                    {lastExportInfo.format === 'jpeg'
                      ? 'JPG'
                      : 'PNG'}
                  </strong>
                </div>

                <div>
                  <span>Размер результата</span>
                  <strong>
                    {formatBytes(lastExportInfo.sizeBytes)}
                  </strong>
                </div>

                <div>
                  <span>Время обработки</span>
                  <strong>
                    {formatDuration(lastExportInfo.durationMs)}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {taskStatus && (
            <TaskDiagnosticsPanel
              status={taskStatus}
              isProcessing={isProcessing}
              onCancel={cancelProcessing}
            />
          )}

          <div className="result-actions">
            <button
              className="download-button"
              type="button"
              disabled={
                isProcessing || !browserSupport.canUseApp
              }
              onClick={downloadResult}
            >
              {isProcessing
                ? 'Обработка изображения...'
                : 'Скачать результат'}
            </button>
          </div>
        </section>
      )}
    </main>
  )
}

export default App