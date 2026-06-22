import type { AdjustmentSettings } from '../api/types'
import type { ImageFeatures } from '../processing/extractImageFeatures'

import { createNormalizedFeatureVector } from './featureVector'

function clampAdjustment(
    value: number,
    min: number,
    max: number,
): number {
    return Math.max(
        min,
        Math.min(max, Math.round(value)),
    )
}

export async function predictEnhancementSettings(
    features: ImageFeatures,
): Promise<AdjustmentSettings> {
    const [
        averageBrightness,
        contrast,
        averageSaturation,
        darkPixelRatio,
        brightPixelRatio,
    ] = createNormalizedFeatureVector(features)

    let brightness =
        100 + (0.52 - averageBrightness) * 90

    if (darkPixelRatio > 0.25) {
        brightness += 6
    }

    if (brightPixelRatio > 0.1) {
        brightness -= 8
    }

    let contrastSetting =
        100 + (0.28 - contrast) * 110

    if (
        darkPixelRatio > 0.12 &&
        brightPixelRatio > 0.12
    ) {
        contrastSetting -= 8
    }

    const saturation =
        100 + (0.45 - averageSaturation) * 90

    return {
        brightness: clampAdjustment(
            brightness,
            70,
            130,
        ),
        contrast: clampAdjustment(
            contrastSetting,
            75,
            135,
        ),
        saturation: clampAdjustment(
            saturation,
            70,
            170,
        ),
    }
}