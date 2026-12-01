'use client'
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Bookmark } from 'lucide-react'
import { loginHref } from '@/app/lib/login'

interface Props {
  movieId: number
  initialWanted: boolean
  className?: string
}

// Adds a film to the watch later list, or takes it off. Signed-out visitors
// are sent to the login form and come back here.
export default function WatchLaterButton({ movieId, initialWanted, className = '' }: Props) {
  const { status } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [wanted, setWanted] = useState(initialWanted)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setWanted(initialWanted)
  }, [initialWanted])

  async function toggle(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (status !== 'authenticated') {
      router.push(loginHref(pathname))
      return
    }
    if (busy) return
    const before = wanted
    setWanted(!before)
    setBusy(true)
    try {
      const res = await fetch('/api/watch-later', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movieId, wanted: !before }),
      })
      if (!res.ok) throw new Error(`Watch later failed: ${res.status}`)
      setWanted((await res.json()).wanted)
    } catch (error) {
      console.error(error)
      setWanted(before)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={wanted}
      className={`inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium border transition-colors ${
        wanted ? 'border-white/40 bg-white/10 text-white' : 'border-white/15 text-white/85 hover:border-white/35 hover:text-white'
      } ${className}`}
    >
      <Bookmark className={`w-4 h-4 ${wanted ? 'fill-current' : ''}`} aria-hidden />
      {wanted ? 'In watch later' : 'Watch later'}
    </button>
  )
}
