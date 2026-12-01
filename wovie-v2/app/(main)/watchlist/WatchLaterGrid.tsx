'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import PosterCard, { type PosterCardMovie } from '@/app/components/PosterCard'

// The watch later films, each with a button to take it off.
export default function WatchLaterGrid({ movies: initial }: { movies: PosterCardMovie[] }) {
  const [movies, setMovies] = useState(initial)
  const [error, setError] = useState('')

  async function remove(movieId: number) {
    const before = movies
    setMovies(ms => ms.filter(m => m.id !== movieId))
    setError('')
    try {
      const res = await fetch('/api/watch-later', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movieId, wanted: false }),
      })
      if (!res.ok) throw new Error(`Watch later failed: ${res.status}`)
    } catch (err) {
      console.error(err)
      setMovies(before)
      setError('Could not take the film off. Try again.')
    }
  }

  return (
    <>
      {error && <p role="alert" className="mb-6 text-sm text-red-400">{error}</p>}
      <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-5 gap-y-8">
        {movies.map(movie => (
          <li key={movie.id} className="relative">
            <PosterCard movie={movie} showFavorite={false} />
            <button
              type="button"
              onClick={() => remove(movie.id)}
              aria-label={`Take ${movie.title} off watch later`}
              title="Take off watch later"
              className="absolute -top-2 -left-2 z-20 w-8 h-8 rounded-full bg-black border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:border-white/50"
            >
              <X className="w-4 h-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
