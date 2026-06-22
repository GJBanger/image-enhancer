/// <reference lib="webworker" />

import { appConfig } from '../config/appConfig'

import type {
  WorkerRequestMessage,
  WorkerResponseMessage,
  WorkerTaskState,
} from '../api/types'

import { enhancePixels } from '../processing/enhancePixels'

const workerScope = self as DedicatedWorkerGlobalScope

function sendMessage(
  message: WorkerResponseMessage,
): void {
  workerScope.postMessage(message)
}

function sendStatus(
  state: WorkerTaskState,
  progress: number,
): void {
  sendMessage({
    type: 'status',
    state,
    progress,
  })
}

function yieldToWorker(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0)
  })
}

workerScope.onmessage = async (
  event: MessageEvent<WorkerRequestMessage>,
) => {
  if (event.data.type !== 'start') {
    return
  }

  const { file, settings, exportSettings } = event.data

  let image: ImageBitmap | null = null

  try {
    sendStatus('decoding', 5)

    image = await createImageBitmap(file)

    const width = image.width
    const height = image.height

    const canvas = new OffscreenCanvas(
      width,
      height,
    )

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error(
        'Не удалось получить контекст OffscreenCanvas.',
      )
    }

    context.drawImage(image, 0, 0)

    image.close()
    image = null

    sendStatus('enhancing', 15)

    const totalChunks = Math.ceil(
      height / appConfig.workerChunkHeight,
    )

    for (
      let chunkIndex = 0;
      chunkIndex < totalChunks;
      chunkIndex += 1
    ) {
      const y = chunkIndex * appConfig.workerChunkHeight

      const currentHeight = Math.min(
        appConfig.workerChunkHeight,
        height - y,
      )

      const imageData = context.getImageData(
        0,
        y,
        width,
        currentHeight,
      )

      enhancePixels(
        imageData.data,
        settings,
      )

      context.putImageData(
        imageData,
        0,
        y,
      )

      const completedPart =
        (chunkIndex + 1) / totalChunks

      const progress =
        15 + Math.round(completedPart * 70)

      sendStatus(
        'enhancing',
        progress,
      )

      await yieldToWorker()
    }

    sendStatus('encoding', 90)

    let exportCanvas = canvas

    if (exportSettings.format === 'jpeg') {
      exportCanvas = new OffscreenCanvas(
        width,
        height,
      )

      const exportContext =
        exportCanvas.getContext('2d')

      if (!exportContext) {
        throw new Error(
          'Не удалось подготовить JPEG-экспорт.',
        )
      }

      exportContext.fillStyle = '#ffffff'
      exportContext.fillRect(0, 0, width, height)
      exportContext.drawImage(canvas, 0, 0)
    }

    const result = await exportCanvas.convertToBlob({
      type:
        exportSettings.format === 'jpeg'
          ? 'image/jpeg'
          : 'image/png',
      quality: exportSettings.quality,
    })

    sendMessage({
      type: 'result',
      result,
    })
  } catch (caughtError) {
    if (image) {
      image.close()
    }

    const error =
      caughtError instanceof Error
        ? caughtError.message
        : 'Произошла неизвестная ошибка в Worker.'

    sendMessage({
      type: 'error',
      error,
    })
  }
}