'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Play, Plus } from 'lucide-react'
import { useAccentColor } from '../hooks/useAccentColor'
import WatchlistDropdown from '@/app/components/WatchlistDropdown'
import FavoriteButton from '@/app/components/FavoriteButton'
import WatchLaterButton from '@/app/components/WatchLaterButton'
import { formatDate, formatMoney, formatRuntime, yearOf } from '@/app/lib/format'
import { loginHref } from '@/app/lib/login'
import RatingChart from './RatingChart'
import FilmRatings, { type Community } from './FilmRatings'
import ShareButton from './ShareButton'

export interface FilmInfo {
  id: number
  title: string
  originalTitle: string
  tagline: string | null
  overview: string
  posterUrl: string | null
  logoUrl: string | null
  releaseDate: string | null
  runtime: number | null
  genres: { id: number; name: string }[]
  voteAverage: number
  voteCount: number
  countries: { iso_3166_1: string; name: string }[]
  budget: number
  revenue: number
  certification: { region: string; certification: string } | null
  hasTrailer: boolean
  /** Only roles TMDB has someone for. */
  crew: { role: string; names: string[] }[]
}

interface FilmState {
  signedIn: boolean
  community: Community | null
  myRating: number | null
  isFavorite: boolean
  wantToWatch: boolean
  watchlists: { id: string; name: string; contains: boolean }[]
}

const iconButton = 'p-3 rounded-lg border border-white/15 text-white/85 hover:border-white/35 hover:text-white transition-colors'
const secondaryButton =
  'inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium border border-white/15 text-white/85 hover:border-white/35 hover:text-white transition-colors'

export default function PosterInfo({ film }: { film: FilmInfo }) {
  const pathname = usePathname()
  const accent = useAccentColor(film.posterUrl ?? undefined)
  const [state, setState] = useState<FilmState | null>(null)
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false)
  const closeWatchlist = useCallback(() => setIsWatchlistOpen(false), [])

  const year = yearOf(film.releaseDate)
  const countryNames = film.countries.map(c => c.name).join(', ')
  const runtime = formatRuntime(film.runtime)

  // Crew first, then facts; anything TMDB doesn't know is left out.
  const details = [
    ...film.crew.map(c => [c.role, c.names.join(', ')] as const),
    ['Release', formatDate(film.releaseDate)] as const,
    ['Country', countryNames] as const,
    ['Budget', formatMoney(film.budget)] as const,
    ['Box office', formatMoney(film.revenue)] as const,
  ].filter((row): row is readonly [string, string] => Boolean(row[1]))

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/movies/${film.id}/state`, { signal: controller.signal })
      .then(res => (res.ok ? res.json() : null))
      .then(data => data && setState(data))
      .catch(() => {})
    return () => controller.abort()
  }, [film.id])

  const facts = [film.certification?.certification, ...film.genres.map(g => g.name), runtime].filter(Boolean)

  return (
    <div className="flex flex-col gap-8 px-4 sm:px-8 -mt-20 relative z-10">
      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-[200px] sm:w-[260px] lg:w-[320px] flex-shrink-0 self-center md:self-start rounded-lg overflow-hidden border border-white/10">
          {film.posterUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- crossOrigin is needed to read its colours for the accent
            <img src={film.posterUrl} alt={`${film.title} poster`} className="w-full block object-cover" crossOrigin="anonymous" />
          ) : (
            <div className="w-full aspect-[2/3] flex items-center justify-center text-white/30">No poster</div>
          )}
        </div>

        <div className="flex-1 md:pt-12 flex flex-col justify-end pb-4">
          <div className="mb-6">
            {film.logoUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- title artwork from TMDB */}
                <img src={film.logoUrl} alt="" className="max-h-[120px] object-contain object-left mb-4" />
                <h1 className="sr-only">{film.title}</h1>
              </>
            ) : (
              <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight mb-2">{film.title}</h1>
            )}
            <p className="text-white/60 text-base">
              {film.originalTitle !== film.title && `${film.originalTitle}, `}
              {year}
              {countryNames && ` · ${countryNames}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-8 mb-6">
            {film.voteCount > 0 ? (
              <RatingChart score={film.voteAverage} votes={film.voteCount} accent={accent.hex} />
            ) : (
              <p className="text-sm text-white/40 max-w-[10rem]">No TMDB votes yet</p>
            )}
            <FilmRatings
              movieId={film.id}
              signedIn={state?.signedIn ?? false}
              loaded={state !== null}
              community={state?.community ?? null}
              myRating={state?.myRating ?? null}
              accent={accent.hex}
              onChange={(myRating, community) => setState(s => (s ? { ...s, myRating, community } : s))}
            />
          </div>

          {facts.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/70 mb-6">
              {facts.map((fact, i) => (
                <span key={`${fact}-${i}`} className="flex items-center gap-2">
                  {i > 0 && <span className="text-white/25" aria-hidden>·</span>}
                  <span title={i === 0 && film.certification ? `Age rating in ${film.certification.region}` : undefined}>{fact}</span>
                </span>
              ))}
            </p>
          )}

          <div className="mb-8">
            {film.tagline && (
              <p className="text-lg mb-3 font-medium" style={{ color: accent.hex }}>
                {film.tagline}
              </p>
            )}
            <p className="text-white/80 text-base leading-relaxed max-w-4xl">
              {film.overview || 'TMDB has no description for this film yet.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 relative">
            {film.hasTrailer && (
              <a
                href="#trailer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold transition-[filter] hover:brightness-110"
                style={{ backgroundColor: accent.hex, color: accent.onAccent }}
              >
                <Play className="w-4 h-4 fill-current" aria-hidden />
                Watch trailer
              </a>
            )}

            <WatchLaterButton movieId={film.id} initialWanted={state?.wantToWatch ?? false} />

            {state?.signedIn ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsWatchlistOpen(open => !open)}
                  aria-expanded={isWatchlistOpen}
                  className={secondaryButton}
                >
                  <Plus className="w-4 h-4" aria-hidden />
                  Add to list
                </button>
                <WatchlistDropdown movieId={film.id} watchlists={state.watchlists} isOpen={isWatchlistOpen} onClose={closeWatchlist} />
              </div>
            ) : (
              <Link href={loginHref(pathname)} className={secondaryButton}>
                <Plus className="w-4 h-4" aria-hidden />
                Add to list
              </Link>
            )}

            <FavoriteButton
              movieId={film.id}
              initialIsFavorite={state?.isFavorite ?? false}
              iconClassName="w-5 h-5"
              className={iconButton}
            />
            <ShareButton title={film.title} className={iconButton} />
          </div>
        </div>
      </div>

      {details.length > 0 && (
        <section className="mt-4" aria-labelledby="details-heading">
          <h2 id="details-heading" className="text-xl font-medium text-white mb-2">Details</h2>
          <dl className="grid md:grid-cols-2 md:gap-x-16">
            {details.map(([label, value]) => (
              <div key={label} className="flex gap-6 py-3 border-b border-white/[0.06]">
                <dt className="w-32 flex-shrink-0 text-sm text-white/40">{label}</dt>
                <dd className="text-sm text-white/85">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  )
}
