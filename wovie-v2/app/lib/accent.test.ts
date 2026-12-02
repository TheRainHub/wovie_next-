import { describe, expect, it } from 'vitest'
import {
  accentFromPixels,
  contrastRatio,
  dominantVividColor,
  FALLBACK_ACCENT,
  PAGE_BACKGROUND,
  readableAccent,
  rgbToHsl,
  textOn,
  type Rgb,
} from './accent'

function pixels(parts: [Rgb, number][]) {
  const out: number[] = []
  for (const [{ r, g, b }, count] of parts) {
    for (let i = 0; i < count; i++) out.push(r, g, b, 255)
  }
  return out
}

const grey = { r: 60, g: 62, b: 66 }
const red = { r: 200, g: 20, b: 25 }

describe('dominantVividColor', () => {
  it('prefers a small vivid patch to a large grey area', () => {
    const color = dominantVividColor(pixels([[grey, 900], [red, 100]]))
    expect(color).not.toBeNull()
    const { h } = rgbToHsl(color!)
    expect(Math.min(h, 1 - h)).toBeLessThan(0.05) // red sits at both ends of the hue circle
  })

  it('ignores specks below 1% of the poster', () => {
    expect(dominantVividColor(pixels([[grey, 1000], [red, 5]]))).toBeNull()
  })

  it('returns null for a black and white poster', () => {
    expect(dominantVividColor(pixels([[{ r: 0, g: 0, b: 0 }, 500], [{ r: 250, g: 250, b: 250 }, 500]]))).toBeNull()
  })

  it('skips transparent pixels', () => {
    expect(dominantVividColor([200, 20, 25, 0])).toBeNull()
  })
})

describe('readableAccent', () => {
  it.each([
    ['dark navy', { r: 10, g: 20, b: 60 }],
    ['dark red', { r: 90, g: 5, b: 10 }],
    ['grey', { r: 50, g: 50, b: 50 }],
    ['bright yellow', { r: 245, g: 197, b: 24 }],
  ])('makes %s readable on the page background', (_, color) => {
    expect(contrastRatio(readableAccent(color), PAGE_BACKGROUND)).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps the hue', () => {
    const navy = { r: 10, g: 20, b: 60 }
    expect(rgbToHsl(readableAccent(navy)).h).toBeCloseTo(rgbToHsl(navy).h, 1)
  })
})

describe('accentFromPixels', () => {
  it('falls back to Wovie red for a colourless poster', () => {
    const accent = accentFromPixels(pixels([[grey, 100]]))
    expect(rgbToHsl(accent).h).toBeCloseTo(rgbToHsl(FALLBACK_ACCENT).h, 1)
    expect(contrastRatio(accent, PAGE_BACKGROUND)).toBeGreaterThanOrEqual(4.5)
  })
})

describe('textOn', () => {
  it('picks the label colour with more contrast', () => {
    expect(textOn({ r: 250, g: 220, b: 100 })).toBe('#000000')
    expect(textOn({ r: 20, g: 30, b: 120 })).toBe('#ffffff')
  })
})
