import Image from 'next/image'
import Link from 'next/link'
import { Star } from 'lucide-react'
import { formatRuntime, formatScore, yearOf } from '@/app/lib/format'
import WatchLaterButton from './WatchLaterButton'

export interface PickMovie {
  id: number
  title: string
  description: string | null
  posterUrl: string | null
  backdropUrl: string | null
  releaseDate: Date | string | null
  rating: number
  voteCount: number
  runtime: number | null
  genres: { genre: { id: number; name: string } }[]
}

interface Props {
  movie: PickMovie
  /** A short line above the title, e.g. why it was picked. */
  note?: string
  wanted?: boolean
  children?: React.ReactNode
}

// One film shown large: the result of a random pick or a swipe match.
export default function FilmPick({ movie, note, wanted = false, children }: Props) {
  const year = yearOf(movie.releaseDate)
  const runtime = formatRuntime(movie.runtime)
  const facts = [year, runtime, ...movie.genres.slice(0, 3).map(g => g.genre.name)].filter(Boolean)

  return (
    <article className="grid sm:grid-cols-[minmax(0,220px)_1fr] gap-6 sm:gap-10 items-end">
      <Link
        href={`/movies/${movie.id}`}
        className="relative block w-40 sm:w-full aspect-[2/3] rounded-lg overflow-hidden bg-card border border-white/10"
      >
        {movie.posterUrl ? (
          <Image src={movie.posterUrl} alt={`${movie.title} poster`} fill sizes="220px" className="object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center p-4 text-center text-white/40">{movie.title}</span>
        )}
      </Link>

      <div className="min-w-0">
        {note && <p className="text-sm font-medium text-white/60 mb-2">{note}</p>}
        <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.05] mb-3">
          <Link href={`/movies/${movie.id}`} className="hover:underline underline-offset-4 decoration-2">
            {movie.title}
          </Link>
        </h2>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/70 mb-4">
          {movie.voteCount > 0 && (
            <span className="flex items-center gap-1 text-white">
              <Star className="w-4 h-4 text-accent-yellow fill-accent-yellow" aria-hidden />
              <span className="font-semibold">{formatScore(movie.rating)}</span>
              <span className="text-white/50">TMDB</span>
            </span>
          )}
          {facts.map(f => (
            <span key={f} className="flex items-center gap-2">
              <span className="text-white/25" aria-hidden>·</span>
              {f}
            </span>
          ))}
        </p>
        {movie.description && <p className="text-white/70 leading-relaxed max-w-2xl line-clamp-4 mb-6">{movie.description}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/movies/${movie.id}`} className="btn-primary">
            Open the film
          </Link>
          <WatchLaterButton movieId={movie.id} initialWanted={wanted} />
          {children}
        </div>
      </div>
    </article>
  )
}
