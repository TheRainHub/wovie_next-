'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { Heart, Star, Undo2, X } from 'lucide-react'
import FilmPick, { type PickMovie } from '@/app/components/FilmPick'
import { formatScore, yearOf } from '@/app/lib/format'
import { loginHref } from '@/app/lib/login'

interface Props {
  genres: { id: number; name: string }[]
  signedIn: boolean
}

interface Choice {
  movie: PickMovie
  liked: boolean
}

interface Match {
  best: { movie: PickMovie; because: string[] }
  others: { movie: PickMovie; because: string[] }[]
}

type Phase = 'loading' | 'swiping' | 'matching' | 'result' | 'error'

const MIN_SWIPES_FOR_EARLY_MATCH = 6
const SWIPE_DISTANCE = 110
const SWIPE_VELOCITY = 600

function because(genres: string[]) {
  if (genres.length === 0) return 'Your best match'
  return `Your match, because you liked ${genres.join(' and ')}`
}

export default function SwipeDeck({ genres, signedIn }: Props) {
  const pathname = usePathname()
  const [genre, setGenre] = useState<number | null>(null)
  const [deck, setDeck] = useState<PickMovie[]>([])
  const [choices, setChoices] = useState<Choice[]>([])
  const [exitDir, setExitDir] = useState(1)
  const [phase, setPhase] = useState<Phase>('loading')
  const [match, setMatch] = useState<Match | null>(null)
  const [saved, setSaved] = useState<'idle' | 'saving' | 'done' | 'failed'>('idle')

  const index = choices.length
  const current = deck[index]
  const next = deck[index + 1]
  const liked = choices.filter(c => c.liked)

  const newDeck = useCallback(async (genreId: number | null) => {
    setPhase('loading')
    setChoices([])
    setMatch(null)
    setSaved('idle')
    try {
      const res = await fetch(`/api/swipe/deck${genreId ? `?genre=${genreId}` : ''}`)
      if (!res.ok) throw new Error(`Deck failed: ${res.status}`)
      const data: { movies: PickMovie[] } = await res.json()
      setDeck(data.movies)
      setPhase('swiping')
    } catch (error) {
      console.error(error)
      setPhase('error')
    }
  }, [])

  useEffect(() => {
    newDeck(null)
  }, [newDeck])

  const finish = useCallback(async (all: Choice[]) => {
    setPhase('matching')
    try {
      const res = await fetch('/api/swipe/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          liked: all.filter(c => c.liked).map(c => c.movie.id),
          skipped: all.filter(c => !c.liked).map(c => c.movie.id),
        }),
      })
      if (!res.ok) throw new Error(`Match failed: ${res.status}`)
      setMatch((await res.json()).match)
      setPhase('result')
    } catch (error) {
      console.error(error)
      setPhase('error')
    }
  }, [])

  const decide = useCallback(
    (isLiked: boolean) => {
      if (phase !== 'swiping' || !current) return
      setExitDir(isLiked ? 1 : -1)
      const all = [...choices, { movie: current, liked: isLiked }]
      setChoices(all)
      if (all.length === deck.length) finish(all)
    },
    [phase, current, choices, deck.length, finish],
  )

  const undo = () => {
    if (phase !== 'swiping' || choices.length === 0) return
    setExitDir(choices.at(-1)!.liked ? 1 : -1)
    setChoices(cs => cs.slice(0, -1))
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return
      if (e.key === 'ArrowRight') decide(true)
      if (e.key === 'ArrowLeft') decide(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [decide])

  async function saveLiked() {
    setSaved('saving')
    try {
      const results = await Promise.all(
        liked.map(c =>
          fetch('/api/watch-later', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ movieId: c.movie.id, wanted: true }),
          }),
        ),
      )
      setSaved(results.every(r => r.ok) ? 'done' : 'failed')
    } catch {
      setSaved('failed')
    }
  }

  function changeGenre(value: string) {
    const id = value ? Number(value) : null
    setGenre(id)
    newDeck(id)
  }

  const canMatchEarly = phase === 'swiping' && choices.length >= MIN_SWIPES_FOR_EARLY_MATCH && liked.length > 0

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-2">Swipe</h1>
          <p className="text-white/60 max-w-md">
            Right for films you would watch, left for the rest. At the end you get the film that fits you best.
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-white/60">
          Deck
          <select
            value={genre ?? ''}
            onChange={e => changeGenre(e.target.value)}
            className="bg-card border border-white/15 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-white/40"
          >
            <option value="">Any genre</option>
            {genres.map(g => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      {phase === 'loading' && <p className="text-white/40 py-24 text-center">Shuffling the deck…</p>}

      {phase === 'error' && (
        <div className="py-24 text-center">
          <p className="text-white/70 mb-5">Something went wrong. Check your connection and try again.</p>
          <button type="button" onClick={() => newDeck(genre)} className="btn-primary">
            Try again
          </button>
        </div>
      )}

      {(phase === 'swiping' || phase === 'matching') && deck.length === 0 && (
        <p className="text-white/60 py-24 text-center">No films in this genre yet. Pick another deck.</p>
      )}

      {(phase === 'swiping' || phase === 'matching') && deck.length > 0 && (
        <div className="flex flex-col items-center">
          <p className="text-sm text-white/50 mb-4 tabular-nums" aria-live="polite">
            {phase === 'matching' ? 'Finding your match…' : `${index + 1} of ${deck.length} · ${liked.length} liked`}
          </p>

          <div className="relative w-[min(340px,82vw)] aspect-[2/3]">
            {next && (
              <div className="absolute inset-0 scale-[0.94] translate-y-4 opacity-50" aria-hidden>
                <CardFace movie={next} />
              </div>
            )}
            <AnimatePresence custom={exitDir} initial={false}>
              {current && phase === 'swiping' && <SwipeCard key={current.id} movie={current} onDecide={decide} />}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-5 mt-8">
            <button
              type="button"
              onClick={() => decide(false)}
              disabled={phase !== 'swiping'}
              aria-label="Skip"
              title="Skip (left arrow)"
              className="w-16 h-16 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:border-white/50 transition-colors disabled:opacity-40"
            >
              <X className="w-7 h-7" />
            </button>
            <button
              type="button"
              onClick={undo}
              disabled={phase !== 'swiping' || choices.length === 0}
              aria-label="Undo"
              title="Undo"
              className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-30"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => decide(true)}
              disabled={phase !== 'swiping'}
              aria-label="I would watch it"
              title="I would watch it (right arrow)"
              className="w-16 h-16 rounded-full bg-accent-strong flex items-center justify-center text-white hover:bg-[#d8353a] transition-colors disabled:opacity-40"
            >
              <Heart className="w-7 h-7 fill-current" />
            </button>
          </div>

          <p className="hidden sm:block text-xs text-white/40 mt-4">Drag the card, or use the arrow keys</p>

          {canMatchEarly && (
            <button
              type="button"
              onClick={() => finish(choices)}
              className="mt-6 text-sm font-medium text-white/70 hover:text-white underline underline-offset-4"
            >
              Enough, show my match
            </button>
          )}
        </div>
      )}

      {phase === 'result' && (
        <div className="border-t border-white/10 pt-10">
          {match ? (
            <>
              <FilmPick movie={match.best.movie} note={because(match.best.because)}>
                <button type="button" onClick={() => newDeck(genre)} className="btn-secondary">
                  Swipe a new deck
                </button>
              </FilmPick>

              {match.others.length > 0 && (
                <section aria-labelledby="also-fits" className="mt-16">
                  <h2 id="also-fits" className="text-xl font-semibold mb-5">Also fits</h2>
                  <ul className="grid grid-cols-3 gap-4 sm:gap-6 max-w-2xl">
                    {match.others.map(({ movie, because: genresMatched }) => (
                      <li key={movie.id}>
                        <SmallPoster movie={movie} caption={genresMatched.join(', ') || yearOf(movie.releaseDate)} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : (
            <div className="py-10">
              <p className="text-2xl font-semibold mb-2">Nothing caught your eye</p>
              <p className="text-white/60 mb-6">Try a new deck, or one genre at a time.</p>
              <button type="button" onClick={() => newDeck(genre)} className="btn-primary">
                Swipe a new deck
              </button>
            </div>
          )}

          {liked.length > 0 && (
            <section aria-labelledby="you-liked" className="mt-16">
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-5">
                <h2 id="you-liked" className="text-xl font-semibold">
                  You liked {liked.length} {liked.length === 1 ? 'film' : 'films'}
                </h2>
                {!signedIn ? (
                  <Link href={loginHref(pathname)} className="text-sm font-medium text-white/70 hover:text-white underline underline-offset-4">
                    Sign in to save them to watch later
                  </Link>
                ) : saved === 'done' ? (
                  <Link href="/watchlist" className="text-sm font-medium text-white/70 hover:text-white underline underline-offset-4">
                    Saved. Open watch later
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={saveLiked}
                    disabled={saved === 'saving'}
                    className="text-sm font-medium text-white/70 hover:text-white underline underline-offset-4 disabled:opacity-50"
                  >
                    {saved === 'saving' ? 'Saving…' : saved === 'failed' ? 'Some failed. Try again' : 'Save all to watch later'}
                  </button>
                )}
              </div>
              <ul className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
                {liked.map(({ movie }) => (
                  <li key={movie.id} className="w-28 flex-shrink-0">
                    <SmallPoster movie={movie} caption={yearOf(movie.releaseDate)} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  )
}

const cardVariants = {
  enter: { scale: 0.94, y: 16, opacity: 0.5 },
  center: { scale: 1, y: 0, opacity: 1, transition: { duration: 0.2 } },
  exit: (dir: number) => ({ x: dir * 520, rotate: dir * 18, opacity: 0, transition: { duration: 0.3 } }),
}

function SwipeCard({ movie, onDecide }: { movie: PickMovie; onDecide: (liked: boolean) => void }) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-240, 240], [-14, 14])
  const yesOpacity = useTransform(x, [30, SWIPE_DISTANCE], [0, 1])
  const noOpacity = useTransform(x, [-SWIPE_DISTANCE, -30], [1, 0])

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) onDecide(true)
    else if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) onDecide(false)
  }

  return (
    <motion.div
      className="absolute inset-0 cursor-grab active:cursor-grabbing touch-none"
      style={{ x, rotate }}
      drag="x"
      dragSnapToOrigin
      dragElastic={0.9}
      onDragEnd={onDragEnd}
      variants={cardVariants}
      initial="enter"
      animate="center"
      exit="exit"
      aria-label={movie.title}
    >
      <CardFace movie={movie} priority />
      <motion.span
        style={{ opacity: yesOpacity }}
        className="absolute top-6 left-5 -rotate-12 px-3 py-1 rounded-md border-[3px] border-[#3ddc84] text-[#3ddc84] text-2xl font-bold pointer-events-none"
        aria-hidden
      >
        Yes
      </motion.span>
      <motion.span
        style={{ opacity: noOpacity }}
        className="absolute top-6 right-5 rotate-12 px-3 py-1 rounded-md border-[3px] border-white text-white text-2xl font-bold pointer-events-none"
        aria-hidden
      >
        Skip
      </motion.span>
    </motion.div>
  )
}

function CardFace({ movie, priority = false }: { movie: PickMovie; priority?: boolean }) {
  const year = yearOf(movie.releaseDate)
  const genres = movie.genres.slice(0, 2).map(g => g.genre.name)
  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden bg-card border border-white/10 select-none">
      {movie.posterUrl && (
        <Image src={movie.posterUrl} alt="" fill priority={priority} draggable={false} sizes="340px" className="object-cover pointer-events-none" />
      )}
      <div className="absolute inset-x-0 bottom-0 pt-24 p-5 bg-gradient-to-t from-black via-black/80 to-transparent">
        <h2 className="text-2xl font-bold leading-tight mb-1">{movie.title}</h2>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-white/75">
          {movie.voteCount > 0 && (
            <span className="flex items-center gap-1 text-white">
              <Star className="w-3.5 h-3.5 text-accent-yellow fill-accent-yellow" aria-hidden />
              {formatScore(movie.rating)}
            </span>
          )}
          {[year, ...genres].filter(Boolean).map(f => (
            <span key={f} className="flex items-center gap-2">
              <span className="text-white/30" aria-hidden>·</span>
              {f}
            </span>
          ))}
        </p>
      </div>
    </div>
  )
}

function SmallPoster({ movie, caption }: { movie: PickMovie; caption: string }) {
  return (
    <Link href={`/movies/${movie.id}`} className="group block">
      <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-card border border-white/10 mb-2">
        {movie.posterUrl && <Image src={movie.posterUrl} alt="" fill sizes="200px" className="object-cover" />}
      </div>
      <p className="text-sm font-medium line-clamp-1 group-hover:underline underline-offset-2">{movie.title}</p>
      {caption && <p className="text-xs text-white/50 line-clamp-1">{caption}</p>}
    </Link>
  )
}
