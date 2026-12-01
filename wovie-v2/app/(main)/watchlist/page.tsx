import type { Metadata } from 'next'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/app/lib/auth'
import { movieCardSelect } from '@/app/lib/catalog'
import { prisma } from '@/app/lib/db'
import { loginHref } from '@/app/lib/login'
import WatchLaterGrid from './WatchLaterGrid'

export const metadata: Metadata = { title: 'Watch later' }

export default async function WatchLaterPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect(loginHref('/watchlist'))

  const rows = await prisma.watchLater.findMany({
    where: { userId: session.user.id },
    orderBy: { addedAt: 'desc' },
    select: { movie: { select: movieCardSelect } },
  })
  const movies = rows.map(r => r.movie)

  return (
    <div className="max-w-[1400px] mx-auto pt-10 pb-20 sm:px-4">
      <header className="flex flex-wrap items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Watch later</h1>
          <p className="text-white/50 mt-2">
            {movies.length === 0 ? 'Nothing saved yet.' : `${movies.length} ${movies.length === 1 ? 'film' : 'films'} you want to see.`}
          </p>
        </div>
        {movies.length > 0 && (
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/pick?from=later" className="btn-primary">
              Pick one for me
            </Link>
            <Link href="/swipe" className="text-sm font-medium text-white/70 hover:text-white underline-offset-4 hover:underline">
              Swipe for something new
            </Link>
          </div>
        )}
      </header>

      {movies.length > 0 ? (
        <WatchLaterGrid movies={movies} />
      ) : (
        <div className="max-w-xl py-10 border-t border-white/10">
          <p className="text-white/70 mb-6">
            Use &ldquo;Watch later&rdquo; on any film page, or swipe through a deck and save what you like.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/swipe" className="btn-primary">
              Start swiping
            </Link>
            <Link href="/movies" className="text-sm font-medium text-white/70 hover:text-white underline-offset-4 hover:underline">
              Browse films
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
