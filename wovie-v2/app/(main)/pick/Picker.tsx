'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import FilmPick, { type PickMovie } from '@/app/components/FilmPick'
import { loginHref } from '@/app/lib/login'

type Source = 'all' | 'later'

interface Props {
  genres: { id: number; name: string }[]
  signedIn: boolean
  initialSource: Source
  initialGenre: number | null
}

const chip = (active: boolean) =>
  `px-3.5 py-1.5 rounded-lg text-sm font-medium flex-shrink-0 transition-colors ${
    active ? 'bg-white text-black' : 'border border-white/15 text-white/70 hover:text-white hover:border-white/30'
  }`

export default function Picker({ genres, signedIn, initialSource, initialGenre }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [source, setSource] = useState<Source>(initialSource)
  const [genre, setGenre] = useState<number | null>(initialGenre)
  const [movie, setMovie] = useState<PickMovie | null>(null)
  const [count, setCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const lastId = useRef<number | null>(null)

  const roll = useCallback(async (from: Source, genreId: number | null) => {
    setLoading(true)
    setError('')
    const params = new URLSearchParams({ from })
    if (genreId) params.set('genre', String(genreId))
    if (lastId.current) params.set('exclude', String(lastId.current))
    try {
      const res = await fetch(`/api/random?${params}`)
      if (!res.ok) throw new Error(`Random pick failed: ${res.status}`)
      const data: { movie: PickMovie | null; count: number } = await res.json()
      setMovie(data.movie)
      setCount(data.count)
      lastId.current = data.movie?.id ?? null
    } catch (err) {
      console.error(err)
      setError('Could not pick a film. Try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    roll(initialSource, initialGenre)
  }, [roll, initialSource, initialGenre])

  // Keep the choice in the URL so it survives a reload and can be shared.
  function choose(nextSource: Source, nextGenre: number | null) {
    if (nextSource === 'later' && !signedIn) {
      router.push(loginHref(`${pathname}?from=later`))
      return
    }
    setSource(nextSource)
    setGenre(nextGenre)
    lastId.current = null
    const params = new URLSearchParams()
    if (nextSource === 'later') params.set('from', 'later')
    if (nextGenre) params.set('genre', String(nextGenre))
    router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false })
    roll(nextSource, nextGenre)
  }

  return (
    <>
      <div className="flex flex-col gap-3 mb-12">
        <div role="group" aria-label="Pick from" className="flex items-center gap-2">
          <button type="button" aria-pressed={source === 'all'} onClick={() => choose('all', genre)} className={chip(source === 'all')}>
            All films
          </button>
          <button type="button" aria-pressed={source === 'later'} onClick={() => choose('later', genre)} className={chip(source === 'later')}>
            My watch later
          </button>
        </div>
        <div role="group" aria-label="Genre" className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
          <button type="button" aria-pressed={genre === null} onClick={() => choose(source, null)} className={chip(genre === null)}>
            Any genre
          </button>
          {genres.map(g => (
            <button key={g.id} type="button" aria-pressed={genre === g.id} onClick={() => choose(source, g.id)} className={chip(genre === g.id)}>
              {g.name}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" className="min-h-[360px] border-t border-white/10 pt-10">
        {error ? (
          <p className="text-red-400">{error}</p>
        ) : movie ? (
          <motion.div key={movie.id} initial={{ opacity: 0 }} animate={{ opacity: loading ? 0.4 : 1 }} transition={{ duration: 0.25 }}>
            <FilmPick
              movie={movie}
              wanted={source === 'later'}
              note={count && count > 1 ? `One of ${count} ${source === 'later' ? 'films on your list' : 'films'}` : undefined}
            >
              <button type="button" onClick={() => roll(source, genre)} disabled={loading} className="btn-secondary">
                {loading ? 'Picking…' : 'Another one'}
              </button>
            </FilmPick>
          </motion.div>
        ) : loading ? (
          <p className="text-white/40">Picking a film…</p>
        ) : source === 'later' ? (
          <div className="max-w-lg">
            <p className="text-white/70 mb-5">
              {genre ? 'Nothing in this genre on your watch later list.' : 'Your watch later list is empty.'} Save a few films first, or pick from
              everything.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <Link href="/swipe" className="btn-primary">Find films by swiping</Link>
              <button type="button" onClick={() => choose('all', genre)} className="text-sm font-medium text-white/70 hover:text-white hover:underline underline-offset-4">
                Pick from all films
              </button>
            </div>
          </div>
        ) : (
          <p className="text-white/60">No films in this genre yet.</p>
        )}
      </div>
    </>
  )
}
