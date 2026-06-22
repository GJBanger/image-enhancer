export type TaskState =
    | 'queued'
    | 'decoding'
    | 'enhancing'
    | 'encoding'
    | 'completed'
    | 'cancelled'
    | 'failed'

export type AdjustmentSettings = {
    brightness: number
    contrast: number
    saturation: number
}

export type OutputFormat = 'png' | 'jpeg'

export type ExportSettings = {
    format: OutputFormat
    quality: number
}

export type TaskStatus = {
    id: string
    state: TaskState
    progress: number
    error?: string
}

export type TaskStatusListener = (
    status: TaskStatus,
) => void

export type WorkerTaskState = Extract<
    TaskState,
    'decoding' | 'enhancing' | 'encoding'
>

export type WorkerRequestMessage = {
    type: 'start'
    file: File
    settings: AdjustmentSettings
    exportSettings: ExportSettings
}

export type WorkerStatusMessage = {
    type: 'status'
    state: WorkerTaskState
    progress: number
}

export type WorkerResultMessage = {
    type: 'result'
    result: Blob
}

export type WorkerErrorMessage = {
    type: 'error'
    error: string
}

export type WorkerResponseMessage =
    | WorkerStatusMessage
    | WorkerResultMessage
    | WorkerErrorMessage