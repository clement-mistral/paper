import { type ReactNode } from 'react'
import { cn } from '~/lib/cn'

/**
 * A ratio as a ring, white on a hero card (track in translucent white).
 * `children` sits in its middle (« 2/7 », « 64 % »). Decorative: the
 * figure it shows is always said in words next to it.
 */
export default function ProgressRing({
  value,
  size = 96,
  stroke = 7,
  className,
  children,
}: {
  /** 0 to 1; above 1 the ring is full. */
  value: number
  size?: number
  stroke?: number
  className?: string
  children?: ReactNode
}) {
  const radius = 40 - stroke / 2 - 2
  const length = 2 * Math.PI * radius
  const ratio = Math.min(1, Math.max(0, value))
  return (
    <span
      className={cn('relative grid shrink-0 place-items-center', className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="rgb(255 255 255 / 0.2)"
          strokeWidth={stroke}
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="white"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - ratio)}
          className="transition-[stroke-dashoffset] duration-700 ease-paper"
        />
      </svg>
      {children}
    </span>
  )
}
