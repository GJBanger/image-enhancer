type RequirementState = 'done' | 'partial' | 'missing'

type RequirementItem = {
    title: string
    description: string
    state: RequirementState
}

type ProjectRequirementsPanelProps = {
    browserSupported: boolean
    hasSelectedImage: boolean
    selectedImageLabel: string | null
}

function getStateLabel(state: RequirementState): string {
    switch (state) {
        case 'done':
            return '✓'

        case 'partial':
            return '•'

        case 'missing':
            return '×'

        default:
            return ''
    }
}

function getStateText(state: RequirementState): string {
    switch (state) {
        case 'done':
            return 'Готово'

        case 'partial':
            return 'Частично'

        case 'missing':
            return 'Не готово'

        default:
            return ''
    }
}

export function ProjectRequirementsPanel({
    browserSupported,
    hasSelectedImage,
    selectedImageLabel,
}: ProjectRequirementsPanelProps) {
    const requirements: RequirementItem[] = [
        {
            title: 'Форматы JPG, PNG и BMP',
            description:
                'Загрузка и обработка основных форматов изображений реализована.',
            state: 'done',
        },
        {
            title: 'Формат HEIC / HEIF',
            description:
                'Поддерживается через динамическую конвертацию в JPEG перед обработкой.',
            state: 'done',
        },
        {
            title: 'Ограничение до 15 Мп',
            description: hasSelectedImage
                ? `Текущее изображение: ${selectedImageLabel}.`
                : 'При выборе файла проверяется разрешение изображения.',
            state: 'done',
        },
        {
            title: 'Асинхронная обработка',
            description:
                'Обработка запускается как задача с идентификатором, статусом и результатом.',
            state: 'done',
        },
        {
            title: 'Web Worker',
            description: browserSupported
                ? 'Браузер поддерживает фоновую обработку изображения.'
                : 'В текущем браузере не все технологии фоновой обработки доступны.',
            state: browserSupported ? 'done' : 'partial',
        },
        {
            title: 'Прогресс и отмена',
            description:
                'Задача сообщает статус обработки и может быть отменена пользователем.',
            state: 'done',
        },
        {
            title: 'Экспорт PNG / JPG',
            description:
                'Пользователь может выбрать формат итогового файла и качество JPG.',
            state: 'done',
        },
        {
            title: 'Контроль размера сборки',
            description:
                'Добавлен скрипт npm run check:size для проверки лимита 10 МБ.',
            state: 'done',
        },
        {
            title: 'ML-модуль автоулучшения',
            description:
                'Подготовлена архитектура признаков и предсказания параметров. Настоящая модель будет подключена позже.',
            state: 'partial',
        },
    ]

    return (
        <section className="requirements-panel">
            <div className="requirements-header">
                <div>
                    <h2>Технические требования</h2>

                    <p>
                        Сводка по реализованным возможностям проекта.
                    </p>
                </div>
            </div>

            <div className="requirements-grid">
                {requirements.map((requirement) => (
                    <article
                        className={`requirement-card requirement-card-${requirement.state}`}
                        key={requirement.title}
                    >
                        <div className="requirement-card-header">
                            <span>
                                {getStateLabel(requirement.state)}
                            </span>

                            <div>
                                <h3>{requirement.title}</h3>

                                <small>
                                    {getStateText(requirement.state)}
                                </small>
                            </div>
                        </div>

                        <p>{requirement.description}</p>
                    </article>
                ))}
            </div>
        </section>
    )
}