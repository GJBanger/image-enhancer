import type { OutputFormat } from '../api/types'

export type ExportHistoryItem = {
    id: string
    fileName: string
    format: OutputFormat
    sizeBytes: number
    durationMs: number
    createdAt: string
}

type ExportHistoryPanelProps = {
    items: ExportHistoryItem[]
    onClear: () => void
}

function formatBytes(bytes: number): string {
    const megabytes = bytes / 1024 / 1024

    if (megabytes >= 1) {
        return `${megabytes.toFixed(2)} МБ`
    }

    return `${(bytes / 1024).toFixed(1)} КБ`
}

function formatDuration(milliseconds: number): string {
    return `${(milliseconds / 1000).toFixed(2)} с`
}

function formatFormat(format: OutputFormat): string {
    return format === 'jpeg' ? 'JPG' : 'PNG'
}

export function ExportHistoryPanel({
    items,
    onClear,
}: ExportHistoryPanelProps) {
    if (items.length === 0) {
        return null
    }

    return (
        <div className="export-history-panel">
            <div className="export-history-header">
                <div>
                    <h2>История экспортов</h2>

                    <p>
                        Последние результаты обработки в текущей сессии.
                    </p>
                </div>

                <button
                    className="clear-history-button"
                    type="button"
                    onClick={onClear}
                >
                    Очистить
                </button>
            </div>

            <div className="export-history-table-wrapper">
                <table className="export-history-table">
                    <thead>
                        <tr>
                            <th>Файл</th>
                            <th>Формат</th>
                            <th>Размер</th>
                            <th>Время</th>
                            <th>Дата</th>
                        </tr>
                    </thead>

                    <tbody>
                        {items.map((item) => (
                            <tr key={item.id}>
                                <td>{item.fileName}</td>
                                <td>{formatFormat(item.format)}</td>
                                <td>{formatBytes(item.sizeBytes)}</td>
                                <td>{formatDuration(item.durationMs)}</td>
                                <td>{item.createdAt}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}