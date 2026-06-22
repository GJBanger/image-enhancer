import { appConfig } from '../config/appConfig'

export type ImageFeatures = {
    sampleWidth: number
    sampleHeight: number
    averageBrightness: number
    contrast: number
    averageSaturation: number
    darkPixelRatio: number
    brightPixelRatio: number
    redAverage: number
    greenAverage: number
    blueAverage: number
}

function loadImageFromFile(
    file: File,
): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file)
        const image = new Image()

        image.onload = () => {
            URL.revokeObjectURL(url)
            resolve(image)
        }

        image.onerror = () => {
            URL.revokeObjectURL(url)

            reject(
                new Error(
                    'Не удалось загрузить изображение для анализа.',
                ),
            )
        }

        image.src = url
    })
}

function getSaturation(
    red: number,
    green: number,
    blue: number,
): number {
    const r = red / 255
    const g = green / 255
    const b = blue / 255

    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)

    if (max === min) {
        return 0
    }

    const lightness = (max + min) / 2
    const delta = max - min

    return delta / (1 - Math.abs(2 * lightness - 1))
}

export async function extractImageFeatures(
    file: File,
): Promise<ImageFeatures> {
    const image = await loadImageFromFile(file)

    const scale = Math.min(
        1,
        appConfig.analysisMaxDimension /
        Math.max(image.naturalWidth, image.naturalHeight),
    )

    const sampleWidth = Math.max(
        1,
        Math.round(image.naturalWidth * scale),
    )

    const sampleHeight = Math.max(
        1,
        Math.round(image.naturalHeight * scale),
    )

    const canvas = document.createElement('canvas')

    canvas.width = sampleWidth
    canvas.height = sampleHeight

    const context = canvas.getContext('2d', {
        willReadFrequently: true,
    })

    if (!context) {
        throw new Error(
            'Браузер не поддерживает Canvas 2D.',
        )
    }

    context.drawImage(
        image,
        0,
        0,
        sampleWidth,
        sampleHeight,
    )

    const imageData = context.getImageData(
        0,
        0,
        sampleWidth,
        sampleHeight,
    )

    const { data } = imageData

    let count = 0

    let luminanceSum = 0
    let luminanceSquareSum = 0
    let saturationSum = 0

    let redSum = 0
    let greenSum = 0
    let blueSum = 0

    let darkPixels = 0
    let brightPixels = 0

    for (let i = 0; i < data.length; i += 4) {
        const alpha = data[i + 3]

        if (alpha < 10) {
            continue
        }

        const red = data[i]
        const green = data[i + 1]
        const blue = data[i + 2]

        const luminance =
            red * 0.2126 +
            green * 0.7152 +
            blue * 0.0722

        const saturation = getSaturation(
            red,
            green,
            blue,
        )

        luminanceSum += luminance
        luminanceSquareSum += luminance * luminance

        saturationSum += saturation

        redSum += red
        greenSum += green
        blueSum += blue

        if (luminance < 45) {
            darkPixels += 1
        }

        if (luminance > 220) {
            brightPixels += 1
        }

        count += 1
    }

    if (count === 0) {
        throw new Error(
            'Изображение не содержит видимых пикселей.',
        )
    }

    const averageLuminance = luminanceSum / count

    const variance =
        luminanceSquareSum / count -
        averageLuminance * averageLuminance

    const standardDeviation = Math.sqrt(
        Math.max(0, variance),
    )

    return {
        sampleWidth,
        sampleHeight,
        averageBrightness:
            (averageLuminance / 255) * 100,
        contrast:
            (standardDeviation / 128) * 100,
        averageSaturation:
            (saturationSum / count) * 100,
        darkPixelRatio:
            (darkPixels / count) * 100,
        brightPixelRatio:
            (brightPixels / count) * 100,
        redAverage: redSum / count,
        greenAverage: greenSum / count,
        blueAverage: blueSum / count,
    }
}