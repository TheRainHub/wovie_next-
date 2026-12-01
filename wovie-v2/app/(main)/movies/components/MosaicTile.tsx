'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Play, Star } from 'lucide-react'
import FavoriteButton from '@/app/components/FavoriteButton'
import type { PosterCardMovie } from '@/app/components/PosterCard'
import { formatScore, isRecentRelease, yearOf } from '@/app/lib/format'
import { youtubeKey, type TileSize } from '@/app/lib/mosaic'

export interface MosaicMovie extends PosterCardMovie {
  description: string | null
  backdropUrl: string | null
  trailerUrl: string | null
}

interface Props {
  movie: MosaicMovie
  size: TileSize
  priority?: boolean
}

const noSubscription = () => () => {}

/** Whether a background trailer may play: not on the server, with reduced motion or with data saver. */
function useCanAutoplay() {
  return useSyncExternalStore(
    noSubscription,
    () =>
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
    () => false,
  )
}

export default function MosaicTile({ movie, size, priority = false }: Props) {
  const year = yearOf(movie.releaseDate)
  const genre = movie.genres[0]?.genre.name ?? ''
  const meta = [year, genre].filter(Boolean).join(' · ')
  const landscape = size === 'wide' || size === 'large' || size === 'video'
  const image = landscape ? movie.backdropUrl : movie.posterUrl

  const sizes =
    size === 'small'
      ? '(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 230px'
      : size === 'tall' || size === 'wide'
        ? '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 460px'
        : '(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 920px'

  return (
    <div className="relative h-full group rounded-lg overflow-hidden bg-card">
      {image ? (
        <Image src={image} alt="" fill priority={priority} sizes={sizes} className="object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-white/30">{movie.title}</span>
      )}
      {size === 'video' && <TrailerLayer youtubeKey={youtubeKey(movie.trailerUrl)} />}

      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none ${
          landscape ? 'h-2/3' : 'h-1/2'
        }`}
      />

      <Link
        href={`/movies/${movie.id}`}
        className="absolute inset-0 z-10 flex flex-col justify-end p-3 sm:p-4 focus-visible:outline-offset-[-3px]"
      >
        {size === 'video' && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 mb-2">
            <Play className="w-3 h-3 fill-current" aria-hidden />
            Trailer
          </span>
        )}
        <h3
          className={`font-semibold text-white leading-tight group-hover:underline underline-offset-4 decoration-2 ${
            size === 'small' ? 'text-sm line-clamp-2' : size === 'large' || size === 'video' ? 'text-2xl sm:text-4xl font-bold tracking-tight' : 'text-lg sm:text-xl'
          }`}
        >
          {movie.title}
        </h3>
        <p className={`text-white/65 mt-1 ${size === 'small' ? 'text-xs' : 'text-sm'}`}>
          {isRecentRelease(movie.releaseDate) && <span className="text-accent font-semibold">New · </span>}
          {meta}
        </p>
        {(size === 'large' || size === 'video') && movie.description && (
          <p className="hidden sm:block text-sm text-white/70 leading-relaxed max-w-xl line-clamp-2 mt-2">{movie.description}</p>
        )}
      </Link>

      <div className="absolute top-2 left-2 right-2 z-20 flex items-start justify-between pointer-events-none">
        <span className="pointer-events-auto">
          <FavoriteButton movieId={movie.id} initialIsFavorite={Boolean(movie.isFavorite)} className="p-2 rounded-full bg-black/55 hover:bg-black/80 transition-colors" />
        </span>
        {movie.voteCount > 0 && (
          <span
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-black/65 text-xs font-semibold text-white"
            title={`TMDB ${formatScore(movie.rating)} from ${movie.voteCount.toLocaleString('en-US')} votes`}
          >
            <Star className="w-3 h-3 text-accent-yellow fill-accent-yellow" aria-hidden />
            <span className="sr-only">TMDB rating</span>
            {formatScore(movie.rating)}
          </span>
        )}
      </div>
    </div>
  )
}

// A muted trailer over the backdrop, only while the tile is on screen.
function TrailerLayer({ youtubeKey: key }: { youtubeKey: string | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const canAutoplay = useCanAutoplay()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || !canAutoplay || !key) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.6 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [canAutoplay, key])

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {visible && key && (
        <iframe
          title="Trailer"
          tabIndex={-1}
          src={`https://www.youtube-nocookie.com/embed/${key}?autoplay=1&mute=1&controls=0&rel=0&loop=1&playlist=${key}&playsinline=1&modestbranding=1&iv_load_policy=3&disablekb=1`}
          allow="autoplay; encrypted-media"
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[135%] aspect-video min-w-[135%] animate-[fadeIn_1.2s_ease-out]"
        />
      )}
    </div>
  )
}
