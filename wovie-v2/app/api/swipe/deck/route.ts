import { NextResponse } from 'next/server'
import { jsonError, parseMovieId } from '@/app/lib/api'
import { swipeDeck } from '@/app/lib/picks'

// GET /api/swipe/deck?genre=18: a fresh shuffled deck.
export async function GET(request: Request) {
  const genre = parseMovieId(new URL(request.url).searchParams.get('genre'))
  try {
    return NextResponse.json({ movies: await swipeDeck(genre) })
  } catch (error) {
    console.error('Error building a swipe deck:', error)
    return jsonError(500, 'Could not load films to swipe')
  }
}
