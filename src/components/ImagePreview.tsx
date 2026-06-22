import { appConfig } from '../config/appConfig'
import {
    useEffect,
    useRef,
    useState,
} from 'react'

import type { AdjustmentSettings } from '../api/types'
import { enhancePixels } from '../processing/enhancePixels'

type ImagePreviewProps = {
    label: string
    imageUrl: string
    sourceWidth: number
    sourceHeight: number
    settings: AdjustmentSettings
    applyEnhancement: boolean
}

export function ImagePreview({
    label,
    imageUrl,
    sourceWidth,
    sourceHeight,
    settings,
    applyEnhancement,
}: ImagePreviewProps) {
    const canvasRef =
        useRef<HTMLCanvasElement | null>(null)

    const [image, setImage] =
        useState<HTMLImageElement | null>(null)

    const [isRendering, setIsRendering] =
        useState(true)

    const [previewError, setPreviewError] =
        useState('')

    useEffect(() => {
        const nextImage = new Image()

        setImage(null)
        setPreviewError('')
        setIsRendering(true)

        nextImage.onload = () => {
            setImage(nextImage)
        }

        nextImage.onerror = () => {
            setPreviewError(
                'Не удалось подготовить предпросмотр.',
            )

            setIsRendering(false)
        }

        nextImage.src = imageUrl

        return () => {
            nextImage.onload = null
            nextImage.onerror = null
        }
    }, [imageUrl])

    useEffect(() => {
        if (!image) {
            return
        }

        setIsRendering(true)

        const timer = window.setTimeout(() => {
            try {
                const canvas = canvasRef.current

                if (!canvas) {
                    return
                }

                const scale = Math.min(
                    1,
                    appConfig.previewMaxDimension /
                    Math.max(sourceWidth, sourceHeight),
                )

                const previewWidth = Math.max(
                    1,
                    Math.round(sourceWidth * scale),
                )

                const previewHeight = Math.max(
                    1,
                    Math.round(sourceHeight * scale),
                )

                canvas.width = previewWidth
                canvas.height = previewHeight

                const context = canvas.getContext(
                    '2d',
                    {
                        willReadFrequently: true,
                    },
                )

                if (!context) {
                    throw new Error(
                        'Браузер не поддерживает Canvas 2D.',
                    )
                }

                context.clearRect(
                    0,
                    0,
                    previewWidth,
                    previewHeight,
                )

                context.drawImage(
                    image,
                    0,
                    0,
                    previewWidth,
                    previewHeight,
                )

                if (applyEnhancement) {
                    const imageData = context.getImageData(
                        0,
                        0,
                        previewWidth,
                        previewHeight,
                    )

                    enhancePixels(
                        imageData.data,
                        settings,
                    )

                    context.putImageData(
                        imageData,
                        0,
                        0,
                    )
                }

                setPreviewError('')
            } catch (caughtError) {
                const message =
                    caughtError instanceof Error
                        ? caughtError.message
                        : 'Не удалось обновить предпросмотр.'

                setPreviewError(message)
            } finally {
                setIsRendering(false)
            }
        }, appConfig.previewRenderDelayMs)

        return () => {
            window.clearTimeout(timer)
        }
    }, [
        image,
        sourceWidth,
        sourceHeight,
        applyEnhancement,
        settings.brightness,
        settings.contrast,
        settings.saturation,
    ])

    return (
        <div className="preview-panel">
            <div className="preview-panel-header">
                {label}
            </div>

            <div className="preview-canvas-wrapper">
                {previewError ? (
                    <p className="error">
                        {previewError}
                    </p>
                ) : (
                    <canvas
                        ref={canvasRef}
                        aria-label={label}
                    />
                )}

                {isRendering && !previewError && (
                    <span className="preview-status">
                        Обновление...
                    </span>
                )}
            </div>
        </div>
    )
}