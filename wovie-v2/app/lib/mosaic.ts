// Tile sizes for the catalogue mosaic. Deterministic (from the film id and
// position), so the server and the browser agree, and loading more films never
// reshuffles the ones already on screen.

export type TileSize = 'small' | 'tall' | 'wide' | 'large' | 'video'

export interface MosaicFilm {
  id: number
  backdropUrl: string | null
  trailerUrl: string | null
}

const VIDEO_EVERY = 11 // at least this many tiles between two trailers
const LARGE_EVERY = 5

/** A stable number in [0, 1) for a film id (Knuth's multiplicative hash). */
export function idNoise(id: number) {
  return ((id * 2654435761) >>> 0) / 2 ** 32
}

export function mosaicSizes(films: MosaicFilm[]): TileSize[] {
  let sinceVideo = VIDEO_EVERY - 4 // the first trailer comes a few tiles in
  let sinceLarge = 0
  return films.map((film, i) => {
    sinceVideo++
    sinceLarge++
    const noise = idNoise(film.id)
    const hasBackdrop = Boolean(film.backdropUrl)

    if (sinceVideo >= VIDEO_EVERY && hasBackdrop && youtubeKey(film.trailerUrl)) {
      sinceVideo = 0
      sinceLarge = 0
      return 'video'
    }
    if (hasBackdrop && (i === 0 || (sinceLarge >= LARGE_EVERY && noise < 0.45))) {
      sinceLarge = 0
      return 'large'
    }
    if (noise < 0.16) return 'tall'
    if (hasBackdrop && noise < 0.34) return 'wide'
    return 'small'
  })
}

/** The YouTube video id from a watch URL, or null. */
export function youtubeKey(url: string | null | undefined) {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.hostname.endsWith('youtube.com')) return parsed.searchParams.get('v')
    if (parsed.hostname === 'youtu.be') return parsed.pathname.slice(1) || null
  } catch {}
  return null
}
