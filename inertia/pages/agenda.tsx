import { useState } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import AgendaItemRow from '~/components/domain/agenda_item_row'
import Page, { HeroLights } from '~/components/ui/page'
import { cn } from '~/lib/cn'
import { domainMeta } from '~/lib/domains'
import { formatLongDate } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import { DOMAINS, type Domain } from '#shared/types/domain'
import type { AgendaItem, AgendaOverview } from '#shared/types/agenda'
import type { InertiaProps } from '~/types'

type Day = AgendaOverview['days'][number]
type Block = { kind: 'day'; day: Day } | { kind: 'free'; from: string; to: string }

/** The days view moves by this many days. */
const SPAN = 14

/**
 * The domain dots on the hero, where the domain tokens are white: fixed,
 * light tints of each colour.
 */
const HERO_DOTS: Record<Domain, string> = {
  budget: '#6ee7b7',
  maison: '#c4b5fd',
  auto: '#7dd3fc',
  menu: '#fdba74',
  sante: '#5eead4',
}

/** On today's tile, white: the domain colours themselves. */
const TODAY_DOTS: Record<Domain, string> = {
  budget: '#059669',
  maison: '#7c5ce0',
  auto: '#2f7fe0',
  menu: '#e8604a',
  sante: '#0d9488',
}

/** Literal classes, for Tailwind: an item as a chip in the month grid. */
const CHIPS: Record<Domain, string> = {
  budget: 'bg-budget-soft text-budget-ink',
  maison: 'bg-maison-soft text-maison-ink',
  auto: 'bg-auto-soft text-auto-ink',
  menu: 'bg-menu-soft text-menu-ink',
  sante: 'bg-sante-soft text-sante-ink',
}

const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' })
const monthShort = new Intl.DateTimeFormat('fr-FR', { month: 'short' })
const monthLong = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })
const dayMonth = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

function dateOf(day: string): Date {
  return new Date(`${day}T12:00:00`)
}

function isoOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function addDays(day: string, days: number): string {
  const date = dateOf(day)
  date.setDate(date.getDate() + days)
  return isoOf(date)
}

function addMonths(month: string, months: number): string {
  const date = dateOf(`${month}-01`)
  date.setMonth(date.getMonth() + months)
  return isoOf(date).slice(0, 7)
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function daysHref(from: string): string {
  return `${urlFor('agenda')}?du=${from}`
}

function monthHref(month: string): string {
  return `${urlFor('agenda')}?vue=mois&mois=${month}`
}

function anchor(day: string): string {
  return `jour-${day}`
}

/** « Aujourd'hui », « Demain », « Hier », or null for another day. */
function relativeDay(day: string, today: string): string | null {
  if (day === today) return 'Aujourd’hui'
  if (day === addDays(today, 1)) return 'Demain'
  if (day === addDays(today, -1)) return 'Hier'
  return null
}

/**
 * Days with something, one section each; the empty days in between are
 * folded into one line (« Du mercredi 18 au samedi 21 : rien de prévu »).
 * Today and tomorrow always have their section when shown.
 */
function blocks(days: Day[], today: string): Block[] {
  const tomorrow = addDays(today, 1)
  const result: Block[] = []
  for (const day of days) {
    if (day.items.length > 0 || day.date === today || day.date === tomorrow) {
      result.push({ kind: 'day', day })
      continue
    }
    const last = result.at(-1)
    if (last?.kind === 'free') last.to = day.date
    else result.push({ kind: 'free', from: day.date, to: day.date })
  }
  return result
}

function nextItem(days: Day[], today: string): AgendaItem | undefined {
  const now = new Date()
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  for (const day of days) {
    if (day.date < today) continue
    for (const item of day.items) {
      if (item.done) continue
      if (day.date > today) return item
      if (item.time === null || item.time >= clock) return item
    }
  }
  return undefined
}

/**
 * The period shown, how much is planned in it, what comes next (when it
 * holds today) and, in the days view, one tile per day.
 */
function Hero({ agenda, days }: { agenda: AgendaOverview; days: Day[] }) {
  const month = agenda.month
  const inPeriod = month ? days.filter((day) => day.date.startsWith(month)) : days
  const total = inPeriod.reduce((sum, day) => sum + day.items.length, 0)
  const holdsToday = agenda.today >= agenda.start && agenda.today <= agenda.end
  const next = holdsToday ? nextItem(days, agenda.today) : undefined
  const past = agenda.end < agenda.today
  const label = month
    ? capitalize(monthLong.format(dateOf(`${month}-01`)))
    : agenda.start === agenda.today
      ? 'Les 14 prochains jours'
      : `Du ${dayMonth.format(dateOf(agenda.start))} au ${dayMonth.format(dateOf(agenda.end))}`
  const busiest = Math.max(1, ...days.map((day) => day.items.length))

  return (
    <section
      aria-label={label}
      className="page-hero hero-mixed flex flex-col gap-5 rounded-hero p-5 sm:p-7"
    >
      <HeroLights />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-white/85 uppercase">
          {label}
        </p>
        <p className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
          {total === 0
            ? past
              ? 'Rien de noté'
              : 'Rien de prévu'
            : `${total} chose${total > 1 ? 's' : ''} ${past ? 'notée' : 'prévue'}${total > 1 ? 's' : ''}`}
        </p>
        {next && (
          <p className="mt-1 text-sm text-white/90">
            Ensuite :{' '}
            <Link href={next.href} className="font-semibold text-white hover:underline">
              {next.title}
            </Link>
            {' · '}
            {next.date === agenda.today ? 'aujourd’hui' : formatLongDate(next.date).toLowerCase()}
            {next.time && ` à ${next.time.replace(':', 'h')}`}
          </p>
        )}
      </div>

      {agenda.view === 'days' && (
        <ol className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {days.map((day) => {
            const date = dateOf(day.date)
            const isToday = day.date === agenda.today
            const count = day.items.length
            return (
              <li key={day.date}>
                <a
                  href={`#${anchor(day.date)}`}
                  aria-label={`${formatLongDate(day.date)} : ${count === 0 ? 'rien de prévu' : `${count} élément${count > 1 ? 's' : ''}`}`}
                  className={cn(
                    'flex h-full min-h-[76px] flex-col items-center gap-1 rounded-card px-1 py-2 text-center transition-[background-color,transform,filter] duration-200 ease-paper hover:-translate-y-0.5',
                    isToday
                      ? 'bg-white text-on-accent shadow-lg'
                      : count > 0
                        ? 'hover:brightness-110'
                        : 'bg-black/10 text-white/75 hover:bg-white/15'
                  )}
                  style={
                    !isToday && count > 0
                      ? { backgroundColor: `rgb(255 255 255 / ${0.12 + (count / busiest) * 0.2})` }
                      : undefined
                  }
                >
                  <span className="text-[10px] font-semibold tracking-wide uppercase opacity-80">
                    {weekday.format(date).replace('.', '')}
                  </span>
                  <span className="text-lg leading-none font-bold tabular-nums">
                    {date.getDate()}
                  </span>
                  <span aria-hidden="true" className="flex flex-wrap justify-center gap-0.5">
                    {day.items.slice(0, 6).map((item) => (
                      <span
                        key={item.key}
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: (isToday ? TODAY_DOTS : HERO_DOTS)[item.domain] }}
                      />
                    ))}
                  </span>
                </a>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

const NAV_BUTTON =
  'inline-flex h-9 items-center gap-1 rounded-control px-2.5 text-label font-medium text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

const VIEW_TAB =
  'inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-label font-semibold transition-colors'

/**
 * The view (14 days or month) and moving in time: before, today, after.
 */
function Navigation({ agenda }: { agenda: AgendaOverview }) {
  const month = agenda.month
  const thisMonth = agenda.today.slice(0, 7)
  const previous = month ? monthHref(addMonths(month, -1)) : daysHref(addDays(agenda.start, -SPAN))
  const next = month ? monthHref(addMonths(month, 1)) : daysHref(addDays(agenda.start, SPAN))
  const atToday = month ? month === thisMonth : agenda.start === agenda.today
  /** Switching view keeps the period: a month opens on its first day (or today). */
  const daysTarget = month ? (month === thisMonth ? agenda.today : `${month}-01`) : agenda.start

  return (
    <nav
      aria-label="Période de l’agenda"
      className="glass flex flex-wrap items-center justify-between gap-2 p-1.5"
    >
      <div className="flex gap-1 rounded-control bg-callout p-1">
        <Link
          href={daysHref(daysTarget)}
          aria-current={month ? undefined : 'page'}
          className={cn(
            VIEW_TAB,
            month ? 'text-muted hover:text-ink' : 'bg-surface text-ink shadow-card'
          )}
        >
          <CalendarRange size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
          14 jours
        </Link>
        <Link
          href={monthHref(month ?? agenda.start.slice(0, 7))}
          aria-current={month ? 'page' : undefined}
          className={cn(
            VIEW_TAB,
            month ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'
          )}
        >
          <CalendarDays size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Mois
        </Link>
      </div>
      <div className="flex items-center gap-1">
        <Link
          href={previous}
          className={NAV_BUTTON}
          aria-label={month ? 'Mois précédent' : '2 semaines plus tôt'}
        >
          <ChevronLeft size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
          <span className="hidden sm:inline">{month ? 'Mois précédent' : 'Plus tôt'}</span>
        </Link>
        {!atToday && (
          <Link
            href={month ? monthHref(thisMonth) : daysHref(agenda.today)}
            className={cn(NAV_BUTTON, 'bg-accent-soft text-accent-ink hover:bg-accent-soft/70')}
          >
            Aujourd’hui
          </Link>
        )}
        <Link
          href={next}
          className={NAV_BUTTON}
          aria-label={month ? 'Mois suivant' : '2 semaines plus tard'}
        >
          <span className="hidden sm:inline">{month ? 'Mois suivant' : 'Plus tard'}</span>
          <ChevronRight size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </Link>
      </div>
    </nav>
  )
}

/**
 * A month as a calendar, Monday to Sunday: each day with its items as
 * chips (dots on a phone); a day opens its 14 days.
 */
function MonthGrid({ month, today, days }: { month: string; today: string; days: Day[] }) {
  return (
    <section aria-label="Calendrier du mois" className="glass p-2 sm:p-3">
      <div aria-hidden="true" className="grid grid-cols-7 gap-1 pb-1.5">
        {WEEKDAYS.map((name) => (
          <span
            key={name}
            className="text-center text-[11px] font-semibold tracking-wide text-muted uppercase"
          >
            {name}
          </span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const outside = !day.date.startsWith(month)
          const isToday = day.date === today
          const count = day.items.length
          return (
            <li key={day.date}>
              <Link
                href={daysHref(day.date)}
                aria-label={`${formatLongDate(day.date)} : ${count === 0 ? 'rien de prévu' : `${count} élément${count > 1 ? 's' : ''}`}`}
                className={cn(
                  'flex h-full min-h-16 flex-col gap-1 rounded-control p-1 transition-[background-color,box-shadow] duration-200 sm:min-h-28 sm:p-1.5',
                  outside && 'opacity-45',
                  isToday
                    ? 'bg-accent-soft/60 ring-2 ring-accent/50'
                    : 'bg-surface/70 ring-1 ring-border/60 hover:bg-surface hover:shadow-card'
                )}
              >
                <span
                  className={cn(
                    'grid size-6 place-items-center self-start rounded-full text-xs font-bold tabular-nums',
                    isToday ? 'bg-accent text-on-accent' : 'text-ink'
                  )}
                >
                  {dateOf(day.date).getDate()}
                </span>
                <span aria-hidden="true" className="hidden flex-col gap-0.5 sm:flex">
                  {day.items.slice(0, 3).map((item) => (
                    <span
                      key={item.key}
                      className={cn(
                        'truncate rounded-[5px] px-1 py-px text-[11px] leading-tight font-medium',
                        CHIPS[item.domain],
                        item.done && 'line-through opacity-60'
                      )}
                    >
                      {item.time && (
                        <span className="tabular-nums opacity-80">
                          {item.time.replace(':', 'h')}{' '}
                        </span>
                      )}
                      {item.title}
                    </span>
                  ))}
                  {count > 3 && <span className="px-1 text-[11px] text-muted">+{count - 3}</span>}
                </span>
                <span aria-hidden="true" className="flex flex-wrap gap-0.5 sm:hidden">
                  {day.items.slice(0, 4).map((item) => (
                    <span
                      key={item.key}
                      className={cn('size-1.5 rounded-full', domainMeta[item.domain].bar)}
                    />
                  ))}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/**
 * A day's tile: weekday, number, month; today's is filled.
 */
function DateTile({ day, highlight }: { day: string; highlight: boolean }) {
  const date = dateOf(day)
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex w-12 shrink-0 flex-col items-center rounded-card py-2 sm:w-[72px]',
        highlight
          ? 'page-hero hero-mixed hero-flat shadow-lg shadow-maison/30'
          : 'bg-callout text-ink'
      )}
    >
      <span className="text-[10px] font-semibold tracking-wide uppercase opacity-80">
        {weekday.format(date).replace('.', '')}
      </span>
      <span className="text-xl leading-tight font-bold tabular-nums sm:text-2xl">
        {date.getDate()}
      </span>
      <span className="text-[10px] opacity-80">{monthShort.format(date).replace('.', '')}</span>
    </span>
  )
}

/** The days view below the hero: each day with something as a panel. */
function DayList({ days, today }: { days: Day[]; today: string }) {
  return (
    <div className="flex flex-col gap-3">
      {blocks(days, today).map((block) => {
        if (block.kind === 'free') {
          return (
            <p
              key={block.from}
              className="ml-6 flex items-center gap-3 border-l-2 border-dashed border-border py-1 pl-6 text-label text-muted sm:ml-9"
            >
              {block.from === block.to
                ? `${formatLongDate(block.from)} : rien de prévu`
                : `Du ${formatLongDate(block.from).toLowerCase()} au ${formatLongDate(block.to).toLowerCase()} : rien de prévu`}
            </p>
          )
        }
        const { day } = block
        const relative = relativeDay(day.date, today)
        return (
          <section
            key={day.date}
            id={anchor(day.date)}
            aria-labelledby={`${anchor(day.date)}-title`}
            className={cn(
              'glass flex scroll-mt-6 gap-3 p-3 sm:gap-5 sm:p-4 [&_li:last-child]:border-b-0',
              day.date === today && 'ring-2 ring-maison/30'
            )}
          >
            <DateTile day={day.date} highlight={day.date === today} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2
                id={`${anchor(day.date)}-title`}
                className="flex flex-wrap items-baseline gap-x-2 pt-1 text-base font-semibold"
              >
                {relative ?? formatLongDate(day.date)}
                {relative && (
                  <span className="text-label font-normal text-muted">
                    {formatLongDate(day.date)}
                  </span>
                )}
                {day.items.length > 0 && (
                  <span className="ml-auto text-label font-normal text-muted">
                    {day.items.length} élément{day.items.length > 1 ? 's' : ''}
                  </span>
                )}
              </h2>
              {day.items.length === 0 ? (
                <p className="py-2 text-label text-muted">Rien de prévu.</p>
              ) : (
                <ul className="flex flex-col">
                  {day.items.map((item) => (
                    <AgendaItemRow key={item.key} item={item} />
                  ))}
                </ul>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/**
 * « Agenda »: 14 days (from today, or any day) or a month, filtered by
 * domain; moved through in time with the navigation bar.
 */
export default function Agenda({ agenda }: InertiaProps<{ agenda: AgendaOverview }>) {
  const [active, setActive] = useState<Domain[]>([...DOMAINS])

  const toggle = (domain: Domain) =>
    setActive((current) =>
      current.includes(domain) ? current.filter((d) => d !== domain) : [...current, domain]
    )

  const days = agenda.days.map((day) => ({
    ...day,
    items: day.items.filter((item) => active.includes(item.domain)),
  }))
  const month = agenda.month
  const counted = month ? agenda.days.filter((day) => day.date.startsWith(month)) : agenda.days
  const counts = new Map<Domain, number>(
    DOMAINS.map((domain) => [
      domain,
      counted.reduce(
        (sum, day) => sum + day.items.filter((item) => item.domain === domain).length,
        0
      ),
    ])
  )

  return (
    <Page bare wide title="Agenda" description="Tout ce qui a une date, tous domaines confondus.">
      <Hero agenda={agenda} days={days} />
      <Navigation agenda={agenda} />

      <div role="group" aria-label="Filtrer par domaine" className="flex flex-wrap gap-2">
        {DOMAINS.map((domain) => {
          const on = active.includes(domain)
          return (
            <button
              key={domain}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(domain)}
              className={cn(
                'inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-label font-medium transition-[background-color,box-shadow,color] duration-200',
                on
                  ? cn(
                      'bg-surface/85 text-ink shadow-card ring-1 backdrop-blur',
                      domainMeta[domain].ring
                    )
                  : 'bg-callout text-muted line-through decoration-muted/50'
              )}
            >
              <span
                aria-hidden="true"
                className={cn('size-2.5 rounded-full', on ? domainMeta[domain].bar : 'bg-border')}
              />
              {domainMeta[domain].label}
              <span className="text-muted tabular-nums">{counts.get(domain)}</span>
            </button>
          )
        })}
      </div>

      {month ? (
        <MonthGrid month={month} today={agenda.today} days={days} />
      ) : (
        <DayList days={days} today={agenda.today} />
      )}
    </Page>
  )
}

Agenda.layout = [AppShell]
