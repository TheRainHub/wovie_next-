'use client'

import { useEffect, useRef, useState } from 'react'

interface Props {
  youtubeKey: string
  /** Size and position of the iframe; make it larger than its box so YouTube's edges are cropped. */
  iframeClassName: string
}

// Skips the rating card and studio logos most trailers open with.
const START = 8
// YouTube shows its title and buttons for the first moments of playback.
const REVEAL_AFTER = 2
// Jump back before the end so the "more videos" screen never appears.
const END_MARGIN = 2

const YOUTUBE_ORIGINS = new Set(['https://www.youtube-nocookie.com', 'https://www.youtube.com'])

interface PlayerInfo {
  playerState?: number
  currentTime?: number
  duration?: number
}

/**
 * A muted trailer used as moving background. It stays invisible (the backdrop
 * behind it shows) except while it is actually playing past its opening, so
 * YouTube's controls, title, pause and end screens are never seen.
 */
export default function BackgroundTrailer({ youtubeKey, iframeClassName }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const player = { state: -1, time: 0, duration: 0 }

    const send = (message: object) =>
      frame.current?.contentWindow?.postMessage(JSON.stringify({ ...message, id: youtubeKey, channel: 'widget' }), '*')
    const command = (func: string, args: unknown[] = []) => send({ event: 'command', func, args })

    // Ask the player to report its state, again until it answers: it may not be ready on load.
    const listen = setInterval(() => send({ event: 'listening' }), 500)
    const giveUp = setTimeout(() => clearInterval(listen), 15000)

    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || !YOUTUBE_ORIGINS.has(e.origin)) return
      clearInterval(listen)
      let data: { event?: string; info?: unknown }
      try {
        data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data
      } catch {
        return
      }
      if (data.event === 'onStateChange' && typeof data.info === 'number') player.state = data.info
      if (data.event === 'infoDelivery' && data.info && typeof data.info === 'object') {
        const info = data.info as PlayerInfo
        if (typeof info.playerState === 'number') player.state = info.playerState
        if (typeof info.currentTime === 'number') player.time = info.currentTime
        if (typeof info.duration === 'number' && info.duration > 0) player.duration = info.duration
      }

      const nearEnd = player.duration > 0 && player.time > player.duration - END_MARGIN
      if (player.state === 0 || nearEnd) {
        command('seekTo', [START, true])
        command('playVideo')
      }
      setVisible(player.state === 1 && player.time >= START + REVEAL_AFTER && !nearEnd)
    }

    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('message', onMessage)
      clearInterval(listen)
      clearTimeout(giveUp)
    }
  }, [youtubeKey])

  const params = new URLSearchParams({
    autoplay: '1',
    mute: '1',
    controls: '0',
    disablekb: '1',
    fs: '0',
    rel: '0',
    playsinline: '1',
    modestbranding: '1',
    iv_load_policy: '3',
    cc_load_policy: '0',
    enablejsapi: '1',
    start: String(START),
  })

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      <iframe
        ref={frame}
        title="Trailer"
        tabIndex={-1}
        src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?${params}`}
        allow="autoplay; encrypted-media"
        className={`absolute pointer-events-none border-0 transition-opacity duration-700 ${iframeClassName}`}
        style={{ opacity: visible ? 1 : 0 }}
      />
    </div>
  )
}
