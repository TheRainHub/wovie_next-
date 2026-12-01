import { NextResponse } from 'next/server'
import { currentUserId, jsonError, parseMovieId, readJson } from '@/app/lib/api'
import { matchFor } from '@/app/lib/picks'

const MAX_SWIPES = 100

function ids(value: unknown) {
  if (!Array.isArray(value)) return null
  const parsed = value.slice(0, MAX_SWIPES).map(parseMovieId)
  return parsed.every((id): id is number => id !== null) ? parsed : null
}

// POST /api/swipe/match `{ liked: number[], skipped: number[] }`
export async function POST(request: Request) {
  const body = await readJson(request)
  const liked = ids(body?.liked)
  const skipped = ids(body?.skipped)
  if (!liked || !skipped) return jsonError(400, '`liked` and `skipped` must be lists of film ids')

  try {
    const match = await matchFor({ liked, skipped, userId: await currentUserId() })
    return NextResponse.json({ match })
  } catch (error) {
    console.error('Error matching a film:', error)
    return jsonError(500, 'Could not find a match')
  }
}
