import type { ProjectStatus } from '#shared/types/projects'
import type { Domain } from '#shared/types/domain'

/**
 * One colour per status of a project. Literal classes, for Tailwind to
 * see them.
 */
export const STATUS_TONES: Record<
  ProjectStatus,
  { dot: string; soft: string; text: string; edge: string }
> = {
  idea: {
    dot: 'bg-maison',
    soft: 'bg-maison-soft',
    text: 'text-maison-ink',
    edge: 'border-l-maison',
  },
  active: {
    dot: 'bg-accent',
    soft: 'bg-accent-soft',
    text: 'text-accent-ink',
    edge: 'border-l-accent',
  },
  paused: {
    dot: 'bg-warning-bar',
    soft: 'bg-warning-soft',
    text: 'text-warning',
    edge: 'border-l-warning-bar',
  },
  done: {
    dot: 'bg-success',
    soft: 'bg-success-soft',
    text: 'text-success',
    edge: 'border-l-success',
  },
}

/**
 * Each project keeps its own colours (its hero, its card), from its id:
 * a domain's gradient or the violet to blue one.
 */
const PALETTE: Array<Domain | 'mixed'> = ['maison', 'auto', 'menu', 'budget', 'mixed']

export function projectHue(id: number): Domain | 'mixed' {
  return PALETTE[id % PALETTE.length]
}

/** Literal classes, for Tailwind to see them. */
export const HUE_CLASSES: Record<Domain | 'mixed', string> = {
  mixed: 'hero-mixed',
  budget: 'hero-budget',
  maison: 'hero-maison',
  auto: 'hero-auto',
  menu: 'hero-menu',
  sante: 'hero-sante',
}

const relative = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })

/** « aujourd’hui », « hier », « il y a 3 jours », « il y a 2 mois ». */
export function touchedAgo(iso: string, now: Date = new Date()): string {
  const days = Math.round((new Date(iso).getTime() - now.getTime()) / 86_400_000)
  if (days > -1) return 'aujourd’hui'
  if (days > -30) return relative.format(days, 'day')
  if (days > -365) return relative.format(Math.round(days / 30), 'month')
  return relative.format(Math.round(days / 365), 'year')
}
