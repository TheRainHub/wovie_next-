import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { movieCardSelect } from './catalog'
import { rankCandidates, shuffle, tasteProfile, type MatchFilm } from './match'

export type PickSource = 'all' | 'later'

// Films well enough known to suggest to someone: a poster and some votes.
const KNOWN: Prisma.MovieWhereInput = { posterUrl: { not: null }, voteCount: { gte: 100 } }

/**
 * One film at random: from the whole catalogue, or from the user's watch
 * later list. `exclude` keeps "Another one" from showing the same film again.
 */
export async function randomMovie({
  source,
  userId,
  genre,
  exclude,
}: {
  source: PickSource
  userId?: string
  genre: number | null
  exclude: number | null
}) {
  const where: Prisma.MovieWhereInput =
    source === 'later' ? { watchLater: { some: { userId: userId ?? '' } } } : { ...KNOWN }
  if (genre) where.genres = { some: { genreId: genre } }

  let filter: Prisma.MovieWhereInput = exclude ? { AND: [where, { id: { not: exclude } }] } : where
  let count = await prisma.movie.count({ where: filter })
  if (count === 0 && exclude) {
    // Only the excluded film fits: showing it again beats showing nothing.
    filter = where
    count = await prisma.movie.count({ where })
  }
  if (count === 0) return { movie: null, count: 0 }

  const movie = await prisma.movie.findFirst({
    where: filter,
    orderBy: { id: 'asc' },
    skip: Math.floor(Math.random() * count),
    select: movieCardSelect,
  })
  return { movie, count }
}

/** A shuffled deck of well-known films to swipe through. */
export async function swipeDeck(genre: number | null, size = 20) {
  const where: Prisma.MovieWhereInput = { ...KNOWN }
  if (genre) where.genres = { some: { genreId: genre } }
  const ids = await prisma.movie.findMany({ where, select: { id: true } })
  const chosen = shuffle(ids.map(r => r.id)).slice(0, size)
  const movies = await prisma.movie.findMany({ where: { id: { in: chosen } }, select: movieCardSelect })
  const byId = new Map(movies.map(m => [m.id, m]))
  return chosen.flatMap(id => (byId.has(id) ? [byId.get(id)!] : []))
}

const matchSelect = {
  id: true,
  releaseDate: true,
  weightedRating: true,
  genres: { select: { genreId: true } },
} satisfies Prisma.MovieSelect

function toMatchFilm(m: Prisma.MovieGetPayload<{ select: typeof matchSelect }>): MatchFilm {
  return {
    id: m.id,
    genreIds: m.genres.map(g => g.genreId),
    year: m.releaseDate ? m.releaseDate.getUTCFullYear() : null,
    weightedRating: m.weightedRating,
  }
}

/**
 * The best film for what was liked and skipped, plus a few runners-up. Films
 * from the deck and films the user has already rated (so has seen) are left
 * out. Null when nothing was liked.
 */
export async function matchFor({ liked, skipped, userId }: { liked: number[]; skipped: number[]; userId?: string }) {
  if (liked.length === 0) return null
  const swipedIds = [...liked, ...skipped]

  const [swiped, rated, wanted, genres] = await Promise.all([
    prisma.movie.findMany({ where: { id: { in: swipedIds } }, select: matchSelect }),
    userId ? prisma.review.findMany({ where: { userId }, select: { movieId: true } }) : [],
    userId ? prisma.watchLater.findMany({ where: { userId }, select: { movieId: true } }) : [],
    prisma.genre.findMany({ select: { id: true, name: true } }),
  ])
  const likedSet = new Set(liked)
  const profile = tasteProfile(
    swiped.filter(m => likedSet.has(m.id)).map(toMatchFilm),
    swiped.filter(m => !likedSet.has(m.id)).map(toMatchFilm),
  )

  const candidates = await prisma.movie.findMany({
    where: { ...KNOWN, id: { notIn: [...swipedIds, ...rated.map(r => r.movieId)] } },
    select: matchSelect,
  })
  const ranked = rankCandidates(profile, candidates.map(toMatchFilm), new Set(wanted.map(w => w.movieId))).slice(0, 4)
  if (ranked.length === 0) return null

  const films = await prisma.movie.findMany({ where: { id: { in: ranked.map(r => r.id) } }, select: movieCardSelect })
  const filmById = new Map(films.map(f => [f.id, f]))
  const genreName = new Map(genres.map(g => [g.id, g.name]))
  const results = ranked.flatMap(r => {
    const movie = filmById.get(r.id)
    return movie ? [{ movie, because: r.matchedGenres.slice(0, 2).map(id => genreName.get(id)).filter(Boolean) as string[] }] : []
  })
  const [best, ...others] = results
  return { best, others }
}
