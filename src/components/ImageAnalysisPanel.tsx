import type { AdjustmentSettings } from '../api/types'
import type { ImageFeatures } from '../processing/extractImageFeatures'

type ImageAnalysisPanelProps = {
    features: ImageFeatures | null
    suggestedSettings: AdjustmentSettings | null
    isAnalyzing: boolean
    disabled: boolean
    onApplySuggested: () => void
}

function formatPercent(value: number): string {
    return `${value.toFixed(1)}%`
}

function formatNumber(value: number): string {
    return value.toFixed(0)
}

export function ImageAnalysisPanel({
    features,
    suggestedSettings,
    isAnalyzing,
    disabled,
    onApplySuggested,
}: ImageAnalysisPanelProps) {
    if (isAnalyzing && !features) {
        return (
            <div className="analysis-panel">
                <h2>Анализ изображения</h2>

                <p className="analysis-muted">
                    Извлекаем характеристики изображения...
                </p>
            </div>
        )
    }

    if (!features || !suggestedSettings) {
        return null
    }

    return (
        <div className="analysis-panel">
            <div className="analysis-header">
                <div>
                    <h2>Анализ изображения</h2>

                    <p>
                        Расчёт выполнен по уменьшенной копии{' '}
                        {features.sampleWidth} × {features.sampleHeight}
                    </p>
                </div>

                {isAnalyzing && (
                    <span className="analysis-badge">
                        Обновление...
                    </span>
                )}
            </div>

            <div className="analysis-grid">
                <div>
                    <span>Средняя яркость</span>
                    <strong>
                        {formatPercent(features.averageBrightness)}
                    </strong>
                </div>

                <div>
                    <span>Контрастность сцены</span>
                    <strong>
                        {formatPercent(features.contrast)}
                    </strong>
                </div>

                <div>
                    <span>Средняя насыщенность</span>
                    <strong>
                        {formatPercent(features.averageSaturation)}
                    </strong>
                </div>

                <div>
                    <span>Тёмные пиксели</span>
                    <strong>
                        {formatPercent(features.darkPixelRatio)}
                    </strong>
                </div>

                <div>
                    <span>Светлые пиксели</span>
                    <strong>
                        {formatPercent(features.brightPixelRatio)}
                    </strong>
                </div>

                <div>
                    <span>Средний RGB</span>
                    <strong>
                        {formatNumber(features.redAverage)}
                        {' / '}
                        {formatNumber(features.greenAverage)}
                        {' / '}
                        {formatNumber(features.blueAverage)}
                    </strong>
                </div>
            </div>

            <div className="suggestion-card">
                <div>
                    <h3>Рекомендуемые параметры</h3>

                    <p>
                        Яркость {suggestedSettings.brightness}%,
                        контрастность {suggestedSettings.contrast}%,
                        насыщенность {suggestedSettings.saturation}%.
                    </p>
                </div>

                <button
                    className="apply-suggestion-button"
                    type="button"
                    disabled={disabled}
                    onClick={onApplySuggested}
                >
                    Применить
                </button>
            </div>
        </div>
    )
}