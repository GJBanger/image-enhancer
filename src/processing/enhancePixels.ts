import type { AdjustmentSettings } from '../api/types'

function clampColor(value: number): number {
    return Math.max(
        0,
        Math.min(255, Math.round(value)),
    )
}

export function enhancePixels(
    data: Uint8ClampedArray,
    settings: AdjustmentSettings,
): void {
    const brightness = settings.brightness / 100
    const contrast = settings.contrast / 100
    const saturation = settings.saturation / 100

    for (let i = 0; i < data.length; i += 4) {
        let red = data[i]
        let green = data[i + 1]
        let blue = data[i + 2]

        red *= brightness
        green *= brightness
        blue *= brightness

        red = (red - 128) * contrast + 128
        green = (green - 128) * contrast + 128
        blue = (blue - 128) * contrast + 128

        const gray =
            red * 0.2126 +
            green * 0.7152 +
            blue * 0.0722

        red = gray + (red - gray) * saturation
        green = gray + (green - gray) * saturation
        blue = gray + (blue - gray) * saturation

        data[i] = clampColor(red)
        data[i + 1] = clampColor(green)
        data[i + 2] = clampColor(blue)
    }
}