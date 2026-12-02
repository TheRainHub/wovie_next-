import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/lib/auth'
import { listGenres } from '@/app/lib/catalog'
import { parseMovieId } from '@/app/lib/api'
import Picker from './Picker'

export const metadata: Metadata = {
  title: 'Random film',
  description: 'Can’t decide? Get one film at random from your watch later list or the whole catalogue.',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function PickPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const [session, genres] = await Promise.all([getServerSession(authOptions), listGenres()])
  const signedIn = Boolean(session?.user?.id)
  const from = params.from === 'later' && signedIn ? 'later' : 'all'
  const genre = parseMovieId(Array.isArray(params.genre) ? params.genre[0] : params.genre)

  return (
    <div className="max-w-5xl mx-auto pt-10 pb-20 sm:px-4">
      <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-2">Random film</h1>
      <p className="text-white/60 mb-8">Can&apos;t decide what to watch? Let chance do it.</p>
      <Picker genres={genres} signedIn={signedIn} initialSource={from} initialGenre={genre} />
    </div>
  )
}
