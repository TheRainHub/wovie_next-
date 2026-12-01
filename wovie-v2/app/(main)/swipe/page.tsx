import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/lib/auth'
import { listGenres } from '@/app/lib/catalog'
import SwipeDeck from './SwipeDeck'

export const metadata: Metadata = {
  title: 'Swipe',
  description: 'Swipe right on films you would watch, left on the rest, and get the one that fits you best.',
}

export default async function SwipePage() {
  const [session, genres] = await Promise.all([getServerSession(authOptions), listGenres()])
  return (
    <div className="max-w-5xl mx-auto pt-10 pb-20 sm:px-4">
      <SwipeDeck genres={genres} signedIn={Boolean(session?.user?.id)} />
    </div>
  )
}
