'use client'
import { useEffect, useState } from 'react'
import { accentFromPixels, FALLBACK_ACCENT, readableAccent, textOn, toHex, type Rgb } from '@/app/lib/accent'

function describe(color: Rgb) {
  return {
    hex: toHex(color),
    rgba: (alpha: number) => `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha})`,
    /** Label colour for text on a fill of this accent. */
    onAccent: textOn(color),
  }
}

const SIZE = 64 // downscaled: enough to find the colours, cheap to read

/** The film page's accent, read from the poster on a canvas (app/lib/accent.ts). */
export function useAccentColor(imageUrl: string | undefined) {
  const [accent, setAccent] = useState(() => describe(readableAccent(FALLBACK_ACCENT)))

  useEffect(() => {
    if (!imageUrl) return
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = imageUrl
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = SIZE
        canvas.height = SIZE
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0, SIZE, SIZE)
        setAccent(describe(accentFromPixels(ctx.getImageData(0, 0, SIZE, SIZE).data)))
      } catch {
        // A tainted canvas (no CORS headers) keeps the default accent.
      }
    }
    return () => {
      img.onload = null
    }
  }, [imageUrl])

  return accent
}
