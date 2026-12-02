import { NextResponse } from 'next/server'
import { currentUserId, jsonError, parseMovieId } from '@/app/lib/api'
import { randomMovie } from '@/app/lib/picks'

// GET /api/random?from=all|later&genre=18&exclude=550
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const source = params.get('from') === 'later' ? 'later' : 'all'
  const genre = parseMovieId(params.get('genre')) // genre ids are positive integers too
  const exclude = parseMovieId(params.get('exclude'))

  const userId = await currentUserId()
  if (source === 'later' && !userId) return jsonError(401, 'Sign in to pick from your watch later list')

  try {
    return NextResponse.json(await randomMovie({ source, userId, genre, exclude }))
  } catch (error) {
    console.error('Error picking a random film:', error)
    return jsonError(500, 'Could not pick a film')
  }
}
