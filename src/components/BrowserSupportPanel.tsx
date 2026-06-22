import type { BrowserSupportReport } from '../utils/browserSupport'

type BrowserSupportPanelProps = {
    report: BrowserSupportReport
}

export function BrowserSupportPanel({
    report,
}: BrowserSupportPanelProps) {
    if (report.canUseApp) {
        return (
            <section className="support-panel support-panel-ok">
                <div>
                    <h2>Совместимость браузера</h2>

                    <p>
                        Браузер поддерживает необходимые технологии
                        для обработки изображений.
                    </p>
                </div>
            </section>
        )
    }

    return (
        <section className="support-panel support-panel-warning">
            <div>
                <h2>Браузер поддерживается не полностью</h2>

                <p>
                    Некоторые технологии недоступны. Обработка
                    изображений может не работать в этом браузере.
                </p>
            </div>

            <div className="support-list">
                {report.capabilities.map((capability) => (
                    <div
                        className="support-item"
                        key={capability.key}
                    >
                        <span>
                            {capability.supported ? '✓' : '×'}
                        </span>

                        <p>{capability.label}</p>
                    </div>
                ))}
            </div>
        </section>
    )
}