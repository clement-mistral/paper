import type { Domain } from '#shared/types/domain'

/**
 * Display metadata for each domain. Class names are written out in full so
 * Tailwind can detect them at build time; never build them dynamically.
 * `tint` and `ring` colour a section of the domain, `check` a checkbox.
 *
 */
export const domainMeta: Record<
  Domain,
  {
    label: string
    text: string
    ink: string
    soft: string
    bar: string
    tint: string
    ring: string
    check: string
  }
> = {
  budget: {
    label: 'Budget',
    text: 'text-budget',
    ink: 'text-budget-ink',
    soft: 'bg-budget-soft',
    bar: 'bg-budget',
    tint: 'bg-linear-to-br from-budget-soft/90 to-budget-soft/30 backdrop-blur-xl',
    ring: 'ring-budget/20',
    check: 'accent-budget',
  },
  maison: {
    label: 'Maison',
    text: 'text-maison',
    ink: 'text-maison-ink',
    soft: 'bg-maison-soft',
    bar: 'bg-maison',
    tint: 'bg-linear-to-br from-maison-soft/90 to-maison-soft/30 backdrop-blur-xl',
    ring: 'ring-maison/20',
    check: 'accent-maison',
  },
  auto: {
    label: 'Auto',
    text: 'text-auto',
    ink: 'text-auto-ink',
    soft: 'bg-auto-soft',
    bar: 'bg-auto',
    tint: 'bg-linear-to-br from-auto-soft/90 to-auto-soft/30 backdrop-blur-xl',
    ring: 'ring-auto/20',
    check: 'accent-auto',
  },
  menu: {
    label: 'Menu',
    text: 'text-menu',
    ink: 'text-menu-ink',
    soft: 'bg-menu-soft',
    bar: 'bg-menu',
    tint: 'bg-linear-to-br from-menu-soft/90 to-menu-soft/30 backdrop-blur-xl',
    ring: 'ring-menu/20',
    check: 'accent-menu',
  },
  sante: {
    label: 'Santé',
    text: 'text-sante',
    ink: 'text-sante-ink',
    soft: 'bg-sante-soft',
    bar: 'bg-sante',
    tint: 'bg-linear-to-br from-sante-soft/90 to-sante-soft/30 backdrop-blur-xl',
    ring: 'ring-sante/20',
    check: 'accent-sante',
  },
}
