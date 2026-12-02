// Picks a film page's accent colour from its poster pixels. The colour has to
// read as text on the page background, so it is chosen for saturation rather
// than area (a grey poster with a red title gives red), then lightened until
// it reaches WCAG AA contrast.

export interface Rgb {
  r: number
  g: number
  b: number
}

export const PAGE_BACKGROUND: Rgb = { r: 13, g: 15, b: 20 } // #0D0F14
export const FALLBACK_ACCENT: Rgb = { r: 232, g: 69, b: 74 } // Wovie red #E8454A
const MIN_CONTRAST = 4.5
const MIN_SHARE = 0.01 // a colour must cover at least 1% of the poster
const MIN_SATURATION = 0.25

export function relativeLuminance({ r, g, b }: Rgb) {
  const channel = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(a: Rgb, b: Rgb) {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export function rgbToHsl({ r, g, b }: Rgb) {
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return { h: h / 6, s, l }
}

export function hslToRgb(h: number, s: number, l: number): Rgb {
  if (s === 0) {
    const v = Math.round(l * 255)
    return { r: v, g: v, b: v }
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  }
}

/**
 * The most striking colour in RGBA pixel data (as from getImageData): similar
 * colours are grouped, and each group scores by its area times its saturation
 * squared, so a small vivid patch beats a large grey one. Null when the poster
 * has no colour worth using.
 */
export function dominantVividColor(pixels: ArrayLike<number>): Rgb | null {
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>()
  let total = 0

  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue
    total++
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
    const key = `${r >> 5}_${g >> 5}_${b >> 5}`
    const bucket = buckets.get(key) ?? { r: 0, g: 0, b: 0, count: 0 }
    bucket.r += r
    bucket.g += g
    bucket.b += b
    bucket.count++
    buckets.set(key, bucket)
  }

  let best: Rgb | null = null
  let bestScore = 0
  for (const bucket of buckets.values()) {
    if (bucket.count < total * MIN_SHARE) continue
    const color = {
      r: Math.round(bucket.r / bucket.count),
      g: Math.round(bucket.g / bucket.count),
      b: Math.round(bucket.b / bucket.count),
    }
    const { s, l } = rgbToHsl(color)
    // Near-black and near-white pixels carry no usable hue.
    if (s < MIN_SATURATION || l < 0.08 || l > 0.92) continue
    const score = bucket.count * s * s
    if (score > bestScore) {
      bestScore = score
      best = color
    }
  }
  return best
}

/**
 * The colour made usable as text and button fill on the dark page: saturation
 * kept between 0.45 and 0.9, lightness raised until the contrast with the
 * background is at least 4.5:1.
 */
export function readableAccent(color: Rgb, background: Rgb = PAGE_BACKGROUND): Rgb {
  const { h, s: rawS, l: rawL } = rgbToHsl(color)
  const s = Math.min(0.9, Math.max(0.45, rawS))
  let l = Math.min(0.75, Math.max(0.45, rawL))
  let result = hslToRgb(h, s, l)
  while (contrastRatio(result, background) < MIN_CONTRAST && l < 0.95) {
    l += 0.02
    result = hslToRgb(h, s, l)
  }
  return result
}

/** Black or white, whichever reads better on the colour. */
export function textOn(color: Rgb): '#000000' | '#ffffff' {
  const black = { r: 0, g: 0, b: 0 }
  const white = { r: 255, g: 255, b: 255 }
  return contrastRatio(color, black) >= contrastRatio(color, white) ? '#000000' : '#ffffff'
}

export function accentFromPixels(pixels: ArrayLike<number>): Rgb {
  return readableAccent(dominantVividColor(pixels) ?? FALLBACK_ACCENT)
}

export function toHex({ r, g, b }: Rgb) {
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')
}
