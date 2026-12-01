'use client'
import { useEffect, useRef } from 'react'
import { formatCount } from '@/app/lib/format'

interface Props {
  score: number // 0–10
  votes: number
  accent: string
}

const SIZE = 120
const STROKE = 8
const R = (SIZE - STROKE) / 2
const CIRC = 2 * Math.PI * R

// The TMDB score as a ring that fills up to score/10 when the page opens.
export default function RatingChart({ score, votes, accent }: Props) {
  const arcRef = useRef<SVGCircleElement>(null)
  const pct = Math.min(score / 10, 1)

  useEffect(() => {
    const arc = arcRef.current
    if (!arc) return
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900
    let start: number | null = null
    let frame = 0
    const draw = (ts: number) => {
      start ??= ts
      const progress = duration ? Math.min((ts - start) / duration, 1) : 1
      const dash = CIRC * pct * (1 - Math.pow(1 - progress, 3))
      arc.setAttribute('stroke-dasharray', `${dash} ${CIRC - dash}`)
      if (progress < 1) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [pct])

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`TMDB rating ${score.toFixed(1)} out of 10`}>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={STROKE} />
        <circle
          ref={arcRef}
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          stroke={accent}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`0 ${CIRC}`}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
        <text x={SIZE / 2} y={SIZE / 2 - 4} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize="26" fontWeight="700">
          {score.toFixed(1)}
        </text>
        <text x={SIZE / 2} y={SIZE / 2 + 20} textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="12">
          TMDB
        </text>
      </svg>
      <span className="text-xs text-white/50 tabular-nums">{formatCount(votes)} votes</span>
    </div>
  )
}
