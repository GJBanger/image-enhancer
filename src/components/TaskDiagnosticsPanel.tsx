import { useState } from 'react'

import type { TaskStatus } from '../api/types'

type TaskDiagnosticsPanelProps = {
    status: TaskStatus
    isProcessing: boolean
    onCancel: () => void
}

function getTaskStateLabel(
    state: TaskStatus['state'],
): string {
    switch (state) {
        case 'queued':
            return 'Задача создана'

        case 'decoding':
            return 'Чтение изображения'

        case 'enhancing':
            return 'Улучшение изображения'

        case 'encoding':
            return 'Создание итогового файла'

        case 'completed':
            return 'Обработка завершена'

        case 'cancelled':
            return 'Обработка отменена'

        case 'failed':
            return 'Произошла ошибка'

        default:
            return state
    }
}

export function TaskDiagnosticsPanel({
    status,
    isProcessing,
    onCancel,
}: TaskDiagnosticsPanelProps) {
    const [isCopied, setIsCopied] = useState(false)

    async function copyTaskId() {
        try {
            await navigator.clipboard.writeText(status.id)

            setIsCopied(true)

            window.setTimeout(() => {
                setIsCopied(false)
            }, 1500)
        } catch {
            setIsCopied(false)
        }
    }

    return (
        <div className="task-panel">
            <div className="task-header">
                <div>
                    <strong>
                        {getTaskStateLabel(status.state)}
                    </strong>

                    <span>{status.progress}%</span>
                </div>

                {isProcessing && (
                    <button
                        className="cancel-button"
                        type="button"
                        onClick={onCancel}
                    >
                        Отменить
                    </button>
                )}
            </div>

            <progress
                className="task-progress"
                max="100"
                value={status.progress}
            />

            <div className="task-diagnostics">
                <div>
                    <span>ID задачи</span>

                    <code>{status.id}</code>
                </div>

                <div>
                    <span>Состояние</span>

                    <strong>{status.state}</strong>
                </div>

                <div>
                    <span>Прогресс</span>

                    <strong>{status.progress}%</strong>
                </div>
            </div>

            {status.error && (
                <p className="task-error">
                    {status.error}
                </p>
            )}

            <button
                className="copy-task-button"
                type="button"
                onClick={copyTaskId}
            >
                {isCopied ? 'ID скопирован' : 'Скопировать ID задачи'}
            </button>
        </div>
    )
}