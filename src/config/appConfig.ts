function readNumber(
    value: string | undefined,
    fallback: number,
): number {
    if (!value) {
        return fallback
    }

    const parsed = Number(value)

    if (!Number.isFinite(parsed) || parsed <= 0) {
        return fallback
    }

    return parsed
}

export const appConfig = {
    maxImageMegapixels: readNumber(
        import.meta.env.VITE_MAX_IMAGE_MEGAPIXELS,
        15,
    ),

    analysisMaxDimension: readNumber(
        import.meta.env.VITE_ANALYSIS_MAX_DIMENSION,
        512,
    ),

    previewMaxDimension: readNumber(
        import.meta.env.VITE_PREVIEW_MAX_DIMENSION,
        1200,
    ),

    previewRenderDelayMs: readNumber(
        import.meta.env.VITE_PREVIEW_RENDER_DELAY_MS,
        60,
    ),

    workerChunkHeight: readNumber(
        import.meta.env.VITE_WORKER_CHUNK_HEIGHT,
        128,
    ),
} as const

export const maxImagePixels =
    appConfig.maxImageMegapixels * 1_000_000