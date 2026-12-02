import { NextResponse } from 'next/server'
import { currentUserId, jsonError, parseMovieId, readJson } from '@/app/lib/api'
import { ensureMovie } from '@/app/lib/catalog'
import { prisma } from '@/app/lib/db'

/** Put a film on your watch later list or take it off: `{ movieId, wanted: true | false }`. */
export async function POST(request: Request) {
  const userId = await currentUserId()
  if (!userId) return jsonError(401, 'Sign in to keep a watch later list')
  const body = await readJson(request)
  const movieId = parseMovieId(body?.movieId)
  if (!movieId) return jsonError(400, 'Invalid film id')
  if (typeof body?.wanted !== 'boolean') return jsonError(400, '`wanted` must be true or false')

  try {
    if (!body.wanted) {
      await prisma.watchLater.deleteMany({ where: { userId, movieId } })
      return NextResponse.json({ wanted: false })
    }
    if (!(await ensureMovie(movieId))) return jsonError(404, 'Film not found')
    await prisma.watchLater.upsert({
      where: { userId_movieId: { userId, movieId } },
      update: {},
      create: { userId, movieId },
    })
    return NextResponse.json({ wanted: true })
  } catch (error) {
    console.error('Error updating watch later:', error)
    return jsonError(500, 'Could not update your watch later list')
  }
}
