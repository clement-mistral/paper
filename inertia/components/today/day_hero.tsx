import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { Check, Flame, Repeat, Sparkles } from 'lucide-react'
import { urlFor } from '~/client'
import { HeroLights } from '~/components/ui/page'
import { cn } from '~/lib/cn'
import { todayIso } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import type { AgendaItem } from '#shared/types/agenda'
import type { HabitRow, RoutineStatus } from '#shared/types/routine'

/** The timeline runs from 6:00 to midnight. */
const START = 6 * 60
const END = 24 * 60
const TICKS = [8, 12, 16, 20]

/** Literal classes, for Tailwind to see them. */
const dots = {
  budget: 'bg-budget',
  maison: 'bg-maison',
  auto: 'bg-auto',
  menu: 'bg-menu',
} as const

function minutesOf(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function position(minutes: number): number {
  return ((Math.min(END, Math.max(START, minutes)) - START) / (END - START)) * 100
}

/**
 * Done over total, as a ring: white on the hero.
 */
function Ring({ done, total }: { done: number; total: number }) {
  const radius = 34
  const length = 2 * Math.PI * radius
  const ratio = total === 0 ? 1 : done / total
  return (
    <div className="relative grid size-24 shrink-0 place-items-center">
      <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="rgb(255 255 255 / 0.18)"
          strokeWidth="7"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="white"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - ratio)}
          className="transition-[stroke-dashoffset] duration-700 ease-paper"
        />
      </svg>
      <span className="text-xl font-bold tabular-nums">
        {done}
        <span className="text-sm font-medium text-white/80">/{total}</span>
      </span>
    </div>
  )
}

/**
 * The hours of the day, with what has a time on it and a pulsing « now ».
 */
function Timeline({ items, now }: { items: AgendaItem[]; now: number }) {
  const timed = items.filter((item) => item.time !== null)
  return (
    <div className="relative mt-1 h-12" aria-hidden="true">
      <div className="absolute inset-x-0 top-3 h-1 rounded-full bg-white/20" />
      <div
        className="absolute top-3 left-0 h-1 rounded-full bg-white/70"
        style={{ width: `${position(now)}%` }}
      />
      {TICKS.map((hour) => (
        <span
          key={hour}
          className="absolute top-7 -translate-x-1/2 text-[11px] text-white/80 tabular-nums"
          style={{ left: `${position(hour * 60)}%` }}
        >
          {hour}h
        </span>
      ))}
      {timed.map((item) => (
        <span
          key={item.key}
          title={`${item.time?.replace(':', 'h')} · ${item.title}`}
          className={cn(
            'absolute top-1.5 size-4 -translate-x-1/2 rounded-full ring-[3px] ring-white',
            dots[item.domain],
            item.done && 'opacity-50'
          )}
          style={{ left: `${position(minutesOf(item.time!))}%` }}
        />
      ))}
      {now >= START && now <= END && (
        <span
          className="hero-now absolute top-1 size-5 -translate-x-1/2 rounded-full border-2 border-white bg-white/30 backdrop-blur"
          style={{ left: `${position(now)}%` }}
        />
      )}
    </div>
  )
}

/**
 * The habits as pills: white once done. Locked once the review is
 * validated.
 */
function HabitPills({ habits, locked }: { habits: HabitRow[]; locked: boolean }) {
  const day = todayIso()
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Habitudes">
      {habits.map((habit) => (
        <li key={habit.id}>
          <button
            type="button"
            aria-pressed={habit.done}
            disabled={locked}
            title={locked ? 'Bilan du jour validé' : undefined}
            onClick={() =>
              router.post(
                urlFor('reviews.habit', { day, id: habit.id }),
                {},
                { preserveScroll: true }
              )
            }
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-label font-medium transition-[background-color,color,transform] duration-200 ease-paper active:scale-95 disabled:cursor-default',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
              habit.done
                ? 'bg-white text-[#4a2fb0] shadow-lift'
                : 'bg-white/12 text-white ring-1 ring-white/35 hover:bg-white/20'
            )}
          >
            {habit.done ? (
              <Check size={14} strokeWidth={2.4} aria-hidden="true" />
            ) : (
              <Repeat size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
            )}
            {habit.name}
          </button>
        </li>
      ))}
    </ul>
  )
}

function nextUp(items: AgendaItem[], now: number): AgendaItem | undefined {
  const open = items.filter((item) => !item.done)
  return (
    open.find((item) => item.time !== null && minutesOf(item.time) >= now) ??
    open.find((item) => item.taskId !== null && item.time === null)
  )
}

/**
 * « Ta journée »: how far the day has gone (ring), what comes next, the
 * hours, the habits and the daily review, in one card.
 */
export default function DayHero({
  items,
  habits,
  routine,
  className,
}: {
  items: AgendaItem[]
  habits: HabitRow[]
  routine: RoutineStatus | null | undefined
  className?: string
}) {
  const date = new Date()
  const now = date.getHours() * 60 + date.getMinutes()
  const checkable = [...items.filter((item) => item.taskId !== null), ...habits]
  const done = checkable.filter((item) => item.done).length
  const left = checkable.length - done
  const next = nextUp(items, now)
  const locked = !!routine?.todayCompleted

  const review = routine?.due
    ? routine.due.label === 'yesterday'
      ? { label: 'Bilan d’hier', hint: 'à compléter avant midi', day: routine.due.day }
      : routine.evening
        ? {
            label: 'Faire le bilan',
            hint: 'deux minutes pour clore la journée',
            day: routine.due.day,
          }
        : null
    : null

  return (
    <section
      aria-label="Ta journée"
      className={cn('page-hero hero-mixed flex flex-col gap-5 rounded-hero p-5 sm:p-7', className)}
    >
      <HeroLights />
      <div className="flex flex-wrap items-start gap-5">
        <Ring done={done} total={checkable.length} />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-white/80 uppercase">
            Ta journée
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {checkable.length === 0
              ? 'Journée libre'
              : left === 0
                ? 'Tout est fait'
                : `${left} ${left > 1 ? 'choses restent' : 'chose reste'}`}
            {checkable.length > 0 && left === 0 && (
              <Sparkles
                size={22}
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
                className="ml-2 inline align-[-2px]"
              />
            )}
          </p>
          {next && (
            <p className="mt-1 text-sm text-white/90">
              Ensuite :{' '}
              <Link href={next.href} className="font-semibold text-white hover:underline">
                {next.title}
              </Link>
              {next.time && ` · ${next.time.replace(':', 'h')}`}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          {routine && routine.streak > 0 && (
            <span className="inline-flex h-7 items-center gap-1 rounded-full bg-black/20 px-2.5 text-label font-semibold backdrop-blur">
              <Flame size={14} strokeWidth={2} aria-hidden="true" className="text-[#ffc65c]" />
              {routine.streak} j
            </span>
          )}
          {locked && (
            <span className="inline-flex h-7 items-center gap-1 rounded-full bg-black/20 px-2.5 text-label font-semibold backdrop-blur">
              <Check size={14} strokeWidth={2.4} aria-hidden="true" />
              Bilan validé
            </span>
          )}
        </div>
      </div>

      <Timeline items={items} now={now} />

      {(habits.length > 0 || review) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <HabitPills habits={habits} locked={locked} />
          {review && (
            <Link
              route="reviews.show"
              routeParams={{ day: review.day }}
              title={review.hint}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-control bg-white px-3.5 text-sm font-semibold text-[#4a2fb0] shadow-lift transition-transform duration-150 ease-paper hover:-translate-y-0.5 active:scale-[0.97] sm:w-auto"
            >
              <Flame size={15} strokeWidth={2} aria-hidden="true" />
              {review.label}
            </Link>
          )}
        </div>
      )}
    </section>
  )
}
