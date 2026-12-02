import { describe, expect, it } from 'vitest'
import { idNoise, mosaicSizes, youtubeKey, type MosaicFilm } from './mosaic'

const films = (n: number, withMedia = true): MosaicFilm[] =>
  Array.from({ length: n }, (_, i) => ({
    id: 1000 + i * 37,
    backdropUrl: withMedia ? `https://image.tmdb.org/t/p/original/${i}.jpg` : null,
    trailerUrl: withMedia ? `https://www.youtube.com/watch?v=key${i}` : null,
  }))

describe('mosaicSizes', () => {
  it('opens with a large tile and mixes sizes', () => {
    const sizes = mosaicSizes(films(40))
    expect(sizes[0]).toBe('large')
    expect(new Set(sizes).size).toBeGreaterThanOrEqual(4)
  })

  it('keeps trailers apart', () => {
    const sizes = mosaicSizes(films(80))
    const videos = sizes.flatMap((s, i) => (s === 'video' ? [i] : []))
    expect(videos.length).toBeGreaterThan(2)
    videos.slice(1).forEach((at, k) => expect(at - videos[k]).toBeGreaterThanOrEqual(11))
  })

  it('uses only poster tiles when there are no backdrops', () => {
    expect(mosaicSizes(films(30, false)).every(s => s === 'small' || s === 'tall')).toBe(true)
  })

  it('does not change earlier tiles when more films load', () => {
    const all = films(60)
    expect(mosaicSizes(all).slice(0, 20)).toEqual(mosaicSizes(all.slice(0, 20)))
  })
})

describe('idNoise', () => {
  it('is stable and in [0, 1)', () => {
    expect(idNoise(550)).toBe(idNoise(550))
    for (const id of [1, 550, 299534, 2 ** 31]) {
      expect(idNoise(id)).toBeGreaterThanOrEqual(0)
      expect(idNoise(id)).toBeLessThan(1)
    }
  })
})

describe('youtubeKey', () => {
  it('reads watch and short links', () => {
    expect(youtubeKey('https://www.youtube.com/watch?v=abc123')).toBe('abc123')
    expect(youtubeKey('https://youtu.be/xyz')).toBe('xyz')
  })

  it('rejects anything else', () => {
    expect(youtubeKey(null)).toBeNull()
    expect(youtubeKey('not a url')).toBeNull()
    expect(youtubeKey('https://vimeo.com/123')).toBeNull()
  })
})
