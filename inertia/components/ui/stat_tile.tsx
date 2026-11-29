import { type ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { cn } from '~/lib/cn'

export type StatTone = 'accent' | 'danger' | 'menu' | 'budget' | 'success'

/** Literal classes, for Tailwind to see them. */
const tones: Record<StatTone, { box: string; value: string; chip: string }> = {
  accent: {
    box: 'from-accent-soft ring-accent/20 hover:shadow-accent/25',
    value: 'text-accent-ink',
    chip: 'bg-accent text-on-accent shadow-accent/40',
  },
  danger: {
    box: 'from-danger-soft ring-danger/20 hover:shadow-danger/25',
    value: 'text-danger',
    chip: 'bg-danger text-white shadow-danger/40 dark:text-bg',
  },
  menu: {
    box: 'from-menu-soft ring-menu/20 hover:shadow-menu/25',
    value: 'text-menu-ink',
    chip: 'bg-menu text-white shadow-menu/40 dark:text-bg',
  },
  budget: {
    box: 'from-budget-soft ring-budget/20 hover:shadow-budget/25',
    value: 'text-budget-ink',
    chip: 'bg-budget text-white shadow-budget/40 dark:text-bg',
  },
  success: {
    box: 'from-success-soft ring-success/20 hover:shadow-success/25',
    value: 'text-success',
    chip: 'bg-success text-white shadow-success/40 dark:text-bg',
  },
}

/**
 * A figure at a glance, on its colour, leading to the page behind it. An
 * icon chip names it (from the tablet up).
 */
export default function StatTile({
  label,
  value,
  href,
  tone,
  icon,
}: {
  label: string
  value: ReactNode
  href: string
  tone: StatTone
  icon?: ReactNode
}) {
  const style = tones[tone]
  return (
    <Link
      href={href}
      className={cn(
        'flex min-w-0 flex-col gap-0.5 rounded-panel bg-linear-to-br to-surface/70 px-3 py-3 shadow-card ring-1 backdrop-blur-xl transition-[box-shadow,transform] duration-200 ease-paper hover:-translate-y-0.5 hover:shadow-xl sm:px-4 sm:py-4',
        style.box
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span
          className={cn(
            'truncate text-xl font-bold tracking-tight tabular-nums sm:text-[1.75rem]',
            style.value
          )}
        >
          {value}
        </span>
        {icon && (
          <span
            aria-hidden="true"
            className={cn(
              'hidden size-9 shrink-0 place-items-center rounded-control shadow-lg sm:grid',
              style.chip
            )}
          >
            {icon}
          </span>
        )}
      </span>
      <span className="line-clamp-2 text-label text-ink/70">{label}</span>
    </Link>
  )
}
