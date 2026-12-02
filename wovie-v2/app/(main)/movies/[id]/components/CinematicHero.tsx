'use client'
import { useScroll, useTransform, motion, useReducedMotion } from 'framer-motion'
import { useSyncExternalStore } from 'react'
import BackgroundTrailer from '@/app/components/BackgroundTrailer'

interface Props {
  backdropUrl: string | null
  trailerKey?: string
}

const noSubscription = () => () => {}

/** True in the browser when the visitor has asked to save data; false on the server. */
function useSaveData() {
  return useSyncExternalStore(
    noSubscription,
    () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData),
    () => true, // server render: no background video until the browser decides
  )
}

// The fixed backdrop behind the film page, with a muted trailer over it once it
// is playing, unless the visitor prefers reduced motion or saves data.
export default function CinematicHero({ backdropUrl, trailerKey }: Props) {
  const { scrollYProgress } = useScroll()
  const reduceMotion = useReducedMotion()
  const saveData = useSaveData()
  const playTrailer = Boolean(trailerKey) && !reduceMotion && !saveData

  // The haze thickens as you scroll, taking the backdrop into the dark.
  const opacity = useTransform(scrollYProgress, [0, 0.3], [0.2, 0.95])

  return (
    <div className="fixed inset-0 w-full h-screen -z-10 bg-[#0D0F14] overflow-hidden" aria-hidden>
      {backdropUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- full-bleed fixed backdrop
        <img src={backdropUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
      )}

      {playTrailer && trailerKey && (
        <BackgroundTrailer
          youtubeKey={trailerKey}
          iframeClassName="top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[max(130vw,231vh)] aspect-video"
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-[#0D0F14]/40 to-[#0D0F14] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0D0F14]/90 via-[#0D0F14]/20 to-transparent pointer-events-none" />
      <motion.div style={{ opacity }} className="absolute inset-0 bg-[#0D0F14] pointer-events-none" />
    </div>
  )
}
