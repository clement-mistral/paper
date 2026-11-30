import { type ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { cn } from '~/lib/cn'
import { usePageDomain } from '~/lib/page_domain'
import type { Domain } from '#shared/types/domain'

export type SectionTone = Domain | 'accent' | 'warning' | 'danger'

/** Literal classes, for Tailwind to see them. */
const tones: Record<SectionTone, { dot: string; surface: string; title: string }> = {
  accent: {
    dot: 'bg-accent ring-accent/20',
    surface: 'bg-linear-to-br from-accent-soft/80 to-accent-soft/30 ring-accent/25',
    title: 'text-accent-ink',
  },
  budget: {
    dot: 'bg-budget ring-budget/20',
    surface: 'bg-linear-to-br from-budget-soft/80 to-budget-soft/30 ring-budget/25',
    title: 'text-budget-ink',
  },
  maison: {
    dot: 'bg-maison ring-maison/20',
    surface: 'bg-linear-to-br from-maison-soft/80 to-maison-soft/30 ring-maison/25',
    title: 'text-maison-ink',
  },
  auto: {
    dot: 'bg-auto ring-auto/20',
    surface: 'bg-linear-to-br from-auto-soft/80 to-auto-soft/30 ring-auto/25',
    title: 'text-auto-ink',
  },
  menu: {
    dot: 'bg-menu ring-menu/20',
    surface: 'bg-linear-to-br from-menu-soft/80 to-menu-soft/30 ring-menu/25',
    title: 'text-menu-ink',
  },
  sante: {
    dot: 'bg-sante ring-sante/20',
    surface: 'bg-linear-to-br from-sante-soft/80 to-sante-soft/30 ring-sante/25',
    title: 'text-sante-ink',
  },
  warning: {
    dot: 'bg-warning-bar ring-warning-bar/20',
    surface: 'bg-linear-to-br from-warning-soft/80 to-warning-soft/30 ring-warning-bar/30',
    title: 'text-warning',
  },
  danger: {
    dot: 'bg-danger ring-danger/20',
    surface: 'bg-linear-to-br from-danger-soft/80 to-danger-soft/30 ring-danger/25',
    title: 'text-danger',
  },
}

/**
 * A titled group of content within a page, laid on a rounded surface.
 * `tone` colours it (a domain, or an alert such as « En retard ») with a
 * tint, a dot and a coloured title; without one, it takes the page's
 * domain, and stays white on the pages that cross the domains. `action`
 * renders a discreet link next to the title.
 */
export default function Section({
  title,
  action,
  tone,
  children,
  className,
}: {
  title: string
  action?: { label: string; href: string }
  tone?: SectionTone
  children: ReactNode
  className?: string
}) {
  const pageDomain = usePageDomain()
  const colour = tone ?? pageDomain
  const style = colour ? tones[colour] : null

  return (
    <section
      className={cn(
        'flex flex-col gap-3 rounded-panel p-4 shadow-card ring-1 backdrop-blur-xl sm:p-5',
        style ? style.surface : 'bg-surface/80 ring-border/70',
        /* The last row of a list needs no rule: the surface ends it. */
        '[&>ul>li:last-child]:border-b-0',
        className
      )}
    >
      <header className="flex items-baseline justify-between gap-4">
        <h2
          className={cn(
            'flex items-center gap-2 text-base font-semibold',
            style ? style.title : 'text-ink'
          )}
        >
          {style && (
            <span
              aria-hidden="true"
              className={cn('size-2.5 shrink-0 rounded-full ring-4', style.dot)}
            />
          )}
          {title}
        </h2>
        {action && (
          <Link
            href={action.href}
            className={cn(
              'text-label transition-colors hover:underline',
              style ? style.title : 'text-accent-ink hover:text-accent'
            )}
          >
            {action.label}
          </Link>
        )}
      </header>
      {children}
    </section>
  )
}
