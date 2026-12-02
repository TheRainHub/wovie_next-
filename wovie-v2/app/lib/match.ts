// The swipe match: what you said yes and no to becomes a taste profile
// (genres and era), and every other film in the catalogue is scored against it.

export interface MatchFilm {
  id: number
  genreIds: number[]
  year: number | null
  /** Bayesian TMDB average, 0–10 (see ratings.ts). */
  weightedRating: number
}

export interface TasteProfile {
  /** Genre id → weight: liked counts 1, skipped −0.5, divided by the number of likes. */
  genres: Map<number, number>
  /** Average release year of the liked films. */
  year: number | null
}

export interface RankedFilm {
  id: number
  score: number
  /** The liked genres this film shares, strongest first. */
  matchedGenres: number[]
}

const SKIP_WEIGHT = 0.5
const QUALITY_WEIGHT = 0.4
const ERA_WEIGHT = 0.2
const ERA_SPAN = 30 // years at which the era penalty is full
const WANTED_BONUS = 0.15

export function tasteProfile(liked: MatchFilm[], skipped: MatchFilm[]): TasteProfile {
  const genres = new Map<number, number>()
  const add = (id: number, delta: number) => genres.set(id, (genres.get(id) ?? 0) + delta)
  for (const film of liked) film.genreIds.forEach(id => add(id, 1))
  for (const film of skipped) film.genreIds.forEach(id => add(id, -SKIP_WEIGHT))
  const likes = Math.max(1, liked.length)
  for (const [id, weight] of genres) genres.set(id, weight / likes)

  const years = liked.map(f => f.year).filter((y): y is number => y !== null)
  const year = years.length ? years.reduce((a, b) => a + b, 0) / years.length : null
  return { genres, year }
}

/**
 * Candidates best first. Genre fit counts most (divided by √genres so a film
 * tagged with everything doesn't win by default), then rating, then how close
 * it is to the era you liked. Films already on your watch later list get a
 * small nudge, since you wanted them anyway.
 */
export function rankCandidates(profile: TasteProfile, candidates: MatchFilm[], wanted: Set<number> = new Set()): RankedFilm[] {
  return candidates
    .map(film => {
      const weights = film.genreIds.map(id => [id, profile.genres.get(id) ?? 0] as const)
      const genreFit = weights.reduce((sum, [, w]) => sum + w, 0) / Math.sqrt(Math.max(1, film.genreIds.length))
      const quality = (film.weightedRating / 10) * QUALITY_WEIGHT
      const era =
        profile.year !== null && film.year !== null
          ? -ERA_WEIGHT * Math.min(1, Math.abs(film.year - profile.year) / ERA_SPAN)
          : 0
      const bonus = wanted.has(film.id) ? WANTED_BONUS : 0
      const matchedGenres = weights
        .filter(([, w]) => w > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([id]) => id)
      return { id: film.id, score: genreFit + quality + era + bonus, matchedGenres, rating: film.weightedRating }
    })
    .sort((a, b) => b.score - a.score || b.rating - a.rating)
    .map(({ id, score, matchedGenres }) => ({ id, score, matchedGenres }))
}

/** Fisher–Yates on a copy. `random` is injectable for tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
