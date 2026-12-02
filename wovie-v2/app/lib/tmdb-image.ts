// TMDB already serves every image in several widths from its own CDN, so
// next/image asks it for the right one instead of resizing through Vercel's
// optimiser (which has a monthly limit and is slow on multi-megabyte originals).

const TMDB_PATH = /^(https:\/\/image\.tmdb\.org\/t\/p\/)(w\d+|original)(\/.+)$/

// TMDB serves a different set of widths per image type. Which type a URL is
// shows in the size it was stored with: backdrops as `original`, posters as
// w342–w780 (app/lib/tmdb.ts). Anything else (actor photos at w185) is left as is.
const BACKDROP_WIDTHS = [780, 1280]
const POSTER_WIDTHS = [342, 500, 780]
const POSTER_SIZES = new Set(['w342', 'w500', 'w780'])

/** The TMDB URL for the smallest available size at least `width` px wide, capped at the largest. */
export function tmdbImageForWidth(src: string, width: number) {
  const match = TMDB_PATH.exec(src)
  if (!match) return src
  const [, base, size, path] = match
  const widths = size === 'original' ? BACKDROP_WIDTHS : POSTER_SIZES.has(size) ? POSTER_WIDTHS : null
  if (!widths) return src
  const chosen = widths.find(w => w >= width) ?? widths[widths.length - 1]
  return `${base}w${chosen}${path}`
}

export default function tmdbLoader({ src, width }: { src: string; width: number }) {
  return tmdbImageForWidth(src, width)
}
