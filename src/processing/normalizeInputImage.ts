const supportedExtensions = [
    'jpg',
    'jpeg',
    'png',
    'bmp',
    'heic',
    'heif',
]

const heicExtensions = ['heic', 'heif']

export const supportedInputAccept =
    '.jpg,.jpeg,.png,.bmp,.heic,.heif'

export const supportedInputFormatsText =
    'JPG, PNG, BMP, HEIC и HEIF'

export type NormalizedInputImage = {
    file: File
    originalName: string
    wasConverted: boolean
    message?: string
}

function getFileExtension(fileName: string): string {
    return (
        fileName
            .split('.')
            .pop()
            ?.toLowerCase() ?? ''
    )
}

function isHeicFile(file: File): boolean {
    const extension = getFileExtension(file.name)

    return (
        heicExtensions.includes(extension) ||
        file.type === 'image/heic' ||
        file.type === 'image/heif'
    )
}

export async function normalizeInputImage(
    file: File,
): Promise<NormalizedInputImage> {
    const extension = getFileExtension(file.name)

    if (!supportedExtensions.includes(extension)) {
        throw new Error(
            `Поддерживаются только ${supportedInputFormatsText}.`,
        )
    }

    if (!isHeicFile(file)) {
        return {
            file,
            originalName: file.name,
            wasConverted: false,
        }
    }

    const { heicTo } = await import('heic-to')

    const converted = await heicTo({
        blob: file,
        type: 'image/jpeg',
        quality: 0.92,
    })

    const convertedBlob = Array.isArray(converted)
        ? converted[0]
        : converted

    if (!(convertedBlob instanceof Blob)) {
        throw new Error(
            'Не удалось преобразовать HEIC/HEIF в JPEG.',
        )
    }

    const convertedFile = new File(
        [convertedBlob],
        file.name,
        {
            type: 'image/jpeg',
            lastModified: file.lastModified,
        },
    )

    return {
        file: convertedFile,
        originalName: file.name,
        wasConverted: true,
        message:
            'HEIC/HEIF был автоматически преобразован в JPEG для обработки в браузере.',
    }
}