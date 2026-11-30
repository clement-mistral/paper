import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import {
  Banknote,
  Cake,
  CalendarCheck,
  Check,
  ChefHat,
  Landmark,
  PiggyBank,
  ReceiptText,
  Repeat,
  Wrench,
} from 'lucide-react'
import { urlFor } from '~/client'
import { cn } from '~/lib/cn'
import { domainMeta } from '~/lib/domains'
import { formatDayMonth } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import type { AgendaItem } from '#shared/types/agenda'

const icons = {
  task: CalendarCheck,
  meal: ChefHat,
  bill: ReceiptText,
  subscription: Repeat,
  maintenance: Wrench,
  equipment_maintenance: Wrench,
  investment_plan: PiggyBank,
  milestone: Landmark,
  income: Banknote,
  date: Cake,
} as const

/** Literal classes, for Tailwind to see them. */
const fills = {
  budget: 'bg-budget border-budget',
  maison: 'bg-maison border-maison',
  auto: 'bg-auto border-auto',
  menu: 'bg-menu border-menu',
  sante: 'bg-sante border-sante',
} as const
const glows = {
  budget: 'hover:shadow-budget/20',
  maison: 'hover:shadow-maison/20',
  auto: 'hover:shadow-auto/20',
  menu: 'hover:shadow-menu/20',
  sante: 'hover:shadow-sante/20',
} as const
const borders = {
  budget: 'border-budget hover:bg-budget-soft',
  maison: 'border-maison hover:bg-maison-soft',
  auto: 'border-auto hover:bg-auto-soft',
  menu: 'border-menu hover:bg-menu-soft',
  sante: 'border-sante hover:bg-sante-soft',
} as const

/**
 * One item of the day as a card tinted by its domain. A task is checked
 * with the round button; other items show their icon and lead to their
 * fiche. `late` marks an overdue one with its date.
 */
export default function ItemCard({ item, late = false }: { item: AgendaItem; late?: boolean }) {
  const meta = domainMeta[item.domain]
  const Icon = icons[item.kind]
  const toggle = () =>
    item.taskId !== null &&
    router.patch(urlFor('tasks.toggle', { id: item.taskId }), {}, { preserveScroll: true })

  return (
    <li
      className={cn(
        'group relative flex min-h-[76px] items-start gap-3 rounded-card p-3.5 ring-1 transition-[box-shadow,transform,opacity] duration-200 ease-paper hover:-translate-y-0.5 hover:shadow-xl',
        late
          ? 'bg-linear-to-br from-danger-soft to-danger-soft/40 ring-danger/30 hover:shadow-danger/20'
          : cn(meta.tint, meta.ring, glows[item.domain]),
        item.done && 'opacity-60'
      )}
    >
      {item.taskId !== null ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={item.done}
          aria-label={`Fait : ${item.title}`}
          onClick={toggle}
          className={cn(
            'relative z-10 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border-2 transition-[background-color,transform] duration-200 ease-paper active:scale-90',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            item.done ? cn(fills[item.domain], 'shadow-md') : borders[item.domain]
          )}
        >
          {item.done && (
            <Check size={14} strokeWidth={3} className="text-white" aria-hidden="true" />
          )}
        </button>
      ) : (
        <span
          aria-hidden="true"
          className="grid size-6 shrink-0 place-items-center rounded-full bg-surface/80"
        >
          <Icon size={14} strokeWidth={ICON_STROKE} className={meta.text} />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          href={item.href}
          className={cn(
            'text-sm leading-snug font-medium text-ink after:absolute after:inset-0 after:rounded-card',
            item.done && 'line-through'
          )}
        >
          {item.title}
        </Link>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-label">
          {late && <span className="font-semibold text-danger">{formatDayMonth(item.date)}</span>}
          {item.time && (
            <span className="rounded-full bg-surface/80 px-2 font-semibold text-ink tabular-nums">
              {item.time.replace(':', 'h')}
            </span>
          )}
          <span className={cn('font-medium', meta.ink)}>{meta.label}</span>
          {item.detail && <span className="truncate text-muted">{item.detail}</span>}
        </span>
      </div>
    </li>
  )
}
