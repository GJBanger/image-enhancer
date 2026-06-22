export type BrowserCapability = {
    key: string
    label: string
    supported: boolean
    required: boolean
}

export type BrowserSupportReport = {
    canUseApp: boolean
    canLoadPreview: boolean
    canProcessInWorker: boolean
    capabilities: BrowserCapability[]
    missingRequired: BrowserCapability[]
}

function isCanvas2DSupported(): boolean {
    const canvas = document.createElement('canvas')

    return Boolean(canvas.getContext('2d'))
}

function isBlobUrlSupported(): boolean {
    return (
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function' &&
        typeof URL.revokeObjectURL === 'function'
    )
}

function isWorkerSupported(): boolean {
    return typeof Worker !== 'undefined'
}

function isCreateImageBitmapSupported(): boolean {
    return typeof createImageBitmap === 'function'
}

function isOffscreenCanvasSupported(): boolean {
    return typeof OffscreenCanvas !== 'undefined'
}

function isOffscreenCanvasExportSupported(): boolean {
    return (
        typeof OffscreenCanvas !== 'undefined' &&
        typeof OffscreenCanvas.prototype.convertToBlob ===
        'function'
    )
}

export function getBrowserSupportReport(): BrowserSupportReport {
    const capabilities: BrowserCapability[] = [
        {
            key: 'blob-url',
            label: 'Временные ссылки на файлы',
            supported: isBlobUrlSupported(),
            required: true,
        },
        {
            key: 'canvas-2d',
            label: 'Canvas 2D для предпросмотра',
            supported: isCanvas2DSupported(),
            required: true,
        },
        {
            key: 'worker',
            label: 'Web Worker для фоновой обработки',
            supported: isWorkerSupported(),
            required: true,
        },
        {
            key: 'create-image-bitmap',
            label: 'Декодирование изображения в Worker',
            supported: isCreateImageBitmapSupported(),
            required: true,
        },
        {
            key: 'offscreen-canvas',
            label: 'OffscreenCanvas для обработки вне интерфейса',
            supported: isOffscreenCanvasSupported(),
            required: true,
        },
        {
            key: 'offscreen-canvas-export',
            label: 'Экспорт результата из OffscreenCanvas',
            supported: isOffscreenCanvasExportSupported(),
            required: true,
        },
    ]

    const missingRequired = capabilities.filter(
        (capability) =>
            capability.required && !capability.supported,
    )

    const canLoadPreview =
        isBlobUrlSupported() && isCanvas2DSupported()

    const canProcessInWorker =
        isWorkerSupported() &&
        isCreateImageBitmapSupported() &&
        isOffscreenCanvasSupported() &&
        isOffscreenCanvasExportSupported()

    return {
        canUseApp:
            canLoadPreview &&
            canProcessInWorker &&
            missingRequired.length === 0,
        canLoadPreview,
        canProcessInWorker,
        capabilities,
        missingRequired,
    }
}