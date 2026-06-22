import type {
    AdjustmentSettings,
    ExportSettings,
    TaskState,
    TaskStatus,
    TaskStatusListener,
    WorkerRequestMessage,
    WorkerResponseMessage,
} from './types'

type InternalTask = {
    status: TaskStatus
    cancelled: boolean
    settled: boolean
    worker: Worker | null
    resultPromise: Promise<Blob>
    resolveResult: (result: Blob) => void
    rejectResult: (error: Error) => void
}

function createTaskId(): string {
    if (typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID()
    }

    return `${Date.now()}-${Math.random()}`
}

export class ImageEnhancementApi {
    private readonly tasks = new Map<
        string,
        InternalTask
    >()

    private readonly listeners =
        new Set<TaskStatusListener>()

    createTask(
        file: File,
        settings: AdjustmentSettings,
        exportSettings: ExportSettings,
    ): string {
        const id = createTaskId()

        let resolveResult!: (result: Blob) => void
        let rejectResult!: (error: Error) => void

        const resultPromise = new Promise<Blob>(
            (resolve, reject) => {
                resolveResult = resolve
                rejectResult = reject
            },
        )

        const task: InternalTask = {
            status: {
                id,
                state: 'queued',
                progress: 0,
            },
            cancelled: false,
            settled: false,
            worker: null,
            resultPromise,
            resolveResult,
            rejectResult,
        }

        this.tasks.set(id, task)
        this.emit(task.status)

        this.runTask(task, file, settings, exportSettings)

        return id
    }

    getTaskStatus(id: string): TaskStatus {
        const task = this.getTask(id)

        return {
            ...task.status,
        }
    }

    getResult(id: string): Promise<Blob> {
        return this.getTask(id).resultPromise
    }

    cancelTask(id: string): boolean {
        const task = this.getTask(id)

        if (
            task.settled ||
            task.status.state === 'completed' ||
            task.status.state === 'cancelled' ||
            task.status.state === 'failed'
        ) {
            return false
        }

        task.cancelled = true
        task.settled = true

        this.stopWorker(task)

        this.updateStatus(
            task,
            'cancelled',
            task.status.progress,
        )

        task.rejectResult(
            new Error('Обработка изображения отменена.'),
        )

        return true
    }

    subscribe(
        listener: TaskStatusListener,
    ): () => void {
        this.listeners.add(listener)

        return () => {
            this.listeners.delete(listener)
        }
    }

    private runTask(
        task: InternalTask,
        file: File,
        settings: AdjustmentSettings,
        exportSettings: ExportSettings,
    ): void {
        try {
            const worker = new Worker(
                new URL(
                    '../workers/enhancement.worker.ts',
                    import.meta.url,
                ),
                {
                    type: 'module',
                },
            )

            task.worker = worker

            worker.onmessage = (
                event: MessageEvent<WorkerResponseMessage>,
            ) => {
                if (task.cancelled || task.settled) {
                    return
                }

                const message = event.data

                switch (message.type) {
                    case 'status':
                        this.updateStatus(
                            task,
                            message.state,
                            message.progress,
                        )
                        break

                    case 'result':
                        task.settled = true

                        this.updateStatus(
                            task,
                            'completed',
                            100,
                        )

                        task.resolveResult(message.result)
                        this.stopWorker(task)
                        break

                    case 'error':
                        this.failTask(
                            task,
                            new Error(message.error),
                        )
                        break
                }
            }

            worker.onerror = () => {
                this.failTask(
                    task,
                    new Error(
                        'Произошла ошибка при выполнении Worker.',
                    ),
                )
            }

            const message: WorkerRequestMessage = {
                type: 'start',
                file,
                settings,
                exportSettings,
            }

            worker.postMessage(message)
        } catch (caughtError) {
            const error =
                caughtError instanceof Error
                    ? caughtError
                    : new Error(
                        'Не удалось запустить обработку.',
                    )

            this.failTask(task, error)
        }
    }

    private failTask(
        task: InternalTask,
        error: Error,
    ): void {
        if (task.cancelled || task.settled) {
            return
        }

        task.settled = true

        this.updateStatus(
            task,
            'failed',
            task.status.progress,
            error.message,
        )

        task.rejectResult(error)
        this.stopWorker(task)
    }

    private stopWorker(task: InternalTask): void {
        if (!task.worker) {
            return
        }

        task.worker.onmessage = null
        task.worker.onerror = null
        task.worker.terminate()
        task.worker = null
    }

    private getTask(id: string): InternalTask {
        const task = this.tasks.get(id)

        if (!task) {
            throw new Error(
                `Задача с идентификатором ${id} не найдена.`,
            )
        }

        return task
    }

    private updateStatus(
        task: InternalTask,
        state: TaskState,
        progress: number,
        error?: string,
    ): void {
        task.status = {
            id: task.status.id,
            state,
            progress,
            error,
        }

        this.emit(task.status)
    }

    private emit(status: TaskStatus): void {
        const event = {
            ...status,
        }

        for (const listener of this.listeners) {
            listener(event)
        }
    }
}