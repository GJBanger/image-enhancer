import type { ImageFeatures } from '../processing/extractImageFeatures'

export const featureNames = [
    'averageBrightness',
    'contrast',
    'averageSaturation',
    'darkPixelRatio',
    'brightPixelRatio',
    'redAverage',
    'greenAverage',
    'blueAverage',
] as const

export type FeatureName = (typeof featureNames)[number]

type FeatureRange = {
    min: number
    max: number
}

const featureRanges: Record<FeatureName, FeatureRange> = {
    averageBrightness: {
        min: 0,
        max: 100,
    },
    contrast: {
        min: 0,
        max: 100,
    },
    averageSaturation: {
        min: 0,
        max: 100,
    },
    darkPixelRatio: {
        min: 0,
        max: 100,
    },
    brightPixelRatio: {
        min: 0,
        max: 100,
    },
    redAverage: {
        min: 0,
        max: 255,
    },
    greenAverage: {
        min: 0,
        max: 255,
    },
    blueAverage: {
        min: 0,
        max: 255,
    },
}

function normalizeValue(
    value: number,
    range: FeatureRange,
): number {
    const normalized =
        (value - range.min) / (range.max - range.min)

    return Math.max(
        0,
        Math.min(1, normalized),
    )
}

export function createFeatureVector(
    features: ImageFeatures,
): number[] {
    return featureNames.map((name) => features[name])
}

export function createNormalizedFeatureVector(
    features: ImageFeatures,
): number[] {
    return featureNames.map((name) =>
        normalizeValue(
            features[name],
            featureRanges[name],
        ),
    )
}