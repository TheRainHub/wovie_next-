import { describe, expect, it } from 'vitest'
import { tmdbImageForWidth } from './tmdb-image'

const poster = 'https://image.tmdb.org/t/p/w500/abc.jpg'
const backdrop = 'https://image.tmdb.org/t/p/original/xyz.jpg'

describe('tmdbImageForWidth', () => {
  it('picks the smallest poster size that covers the width', () => {
    expect(tmdbImageForWidth(poster, 256)).toBe('https://image.tmdb.org/t/p/w342/abc.jpg')
    expect(tmdbImageForWidth(poster, 384)).toBe('https://image.tmdb.org/t/p/w500/abc.jpg')
    expect(tmdbImageForWidth('https://image.tmdb.org/t/p/w342/abc.jpg', 640)).toBe('https://image.tmdb.org/t/p/w780/abc.jpg')
  })

  it('caps posters at w780 and backdrops at w1280, never the original', () => {
    expect(tmdbImageForWidth(poster, 1920)).toBe('https://image.tmdb.org/t/p/w780/abc.jpg')
    expect(tmdbImageForWidth(backdrop, 3840)).toBe('https://image.tmdb.org/t/p/w1280/xyz.jpg')
  })

  it('uses backdrop sizes for images stored as original', () => {
    expect(tmdbImageForWidth(backdrop, 384)).toBe('https://image.tmdb.org/t/p/w780/xyz.jpg')
    expect(tmdbImageForWidth(backdrop, 1080)).toBe('https://image.tmdb.org/t/p/w1280/xyz.jpg')
  })

  it('leaves actor photos and other images alone', () => {
    expect(tmdbImageForWidth('https://image.tmdb.org/t/p/w185/face.jpg', 640)).toBe('https://image.tmdb.org/t/p/w185/face.jpg')
    expect(tmdbImageForWidth('/local.png', 640)).toBe('/local.png')
    expect(tmdbImageForWidth('https://example.com/t/p/w500/a.jpg', 640)).toBe('https://example.com/t/p/w500/a.jpg')
  })
})
