import { type FormEvent, useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { Cake, ChevronRight, Heart, PartyPopper, Pencil, Star, Trash2 } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import Button from '~/components/ui/button'
import Page from '~/components/ui/page'
import Section from '~/components/ui/section'
import { cn } from '~/lib/cn'
import { ICON_STROKE } from '~/lib/icons'
import {
  HOUSEHOLD_DATE_KINDS,
  householdDateKindLabels,
  type HouseholdDateKind,
  type HouseholdDateRow,
} from '#shared/types/maison'
import type { InertiaProps } from '~/types'

const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
]

const SHORT_MONTHS = [
  'janv',
  'févr',
  'mars',
  'avr',
  'mai',
  'juin',
  'juil',
  'août',
  'sept',
  'oct',
  'nov',
  'déc',
]

const KIND_ICONS: Record<HouseholdDateKind, typeof Cake> = {
  birthday: Cake,
  wedding: Heart,
  celebration: PartyPopper,
  other: Star,
}

const FIELD =
  'h-10 w-full min-w-0 rounded-control border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none'

/** « aujourd’hui », « demain », « dans 12 jours ». */
function untilLabel(days: number): string {
  if (days === 0) return 'aujourd’hui'
  if (days === 1) return 'demain'
  return `dans ${days} jours`
}

/**
 * Adds a date, or edits one: a label, its kind, the day and month, and
 * the year when known (for the age).
 */
function DateForm({ date, onDone }: { date?: HouseholdDateRow; onDone?: () => void }) {
  const [label, setLabel] = useState(date?.label ?? '')
  const [kind, setKind] = useState<HouseholdDateKind>(date?.kind ?? 'birthday')
  const [day, setDay] = useState(date ? String(date.day) : '')
  const [month, setMonth] = useState(date ? String(date.month) : '')
  const [year, setYear] = useState(date?.year ? String(date.year) : '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const payload = {
      label,
      kind,
      day: Number(day),
      month: Number(month),
      year: year.trim() === '' ? null : Number(year),
    }
    const options = {
      preserveScroll: true,
      onStart: () => setProcessing(true),
      onFinish: () => setProcessing(false),
      onError: (found: Record<string, string>) => setErrors(found),
      onSuccess: () => {
        setErrors({})
        if (date) onDone?.()
        else {
          setLabel('')
          setDay('')
          setMonth('')
          setYear('')
        }
      },
    }
    if (date) router.put(urlFor('household_dates.update', { id: date.id }), payload, options)
    else router.post(urlFor('household_dates.store'), payload, options)
  }

  const prefix = date ? `date-${date.id}` : 'date-new'
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Quoi</span>
          <input
            id={`${prefix}-label`}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Anniversaire de Léa, la Fête des mères…"
            required
            maxLength={120}
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Type</span>
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as HouseholdDateKind)}
            className={FIELD}
          >
            {HOUSEHOLD_DATE_KINDS.map((value) => (
              <option key={value} value={value}>
                {householdDateKindLabels[value]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-[5rem_1fr_7rem] gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Jour</span>
          <input
            type="number"
            min={1}
            max={31}
            value={day}
            onChange={(event) => setDay(event.target.value)}
            required
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Mois</span>
          <select
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            required
            className={FIELD}
          >
            <option value="" disabled>
              Choisir
            </option>
            {MONTHS.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Année</span>
          <input
            type="number"
            min={1900}
            value={year}
            onChange={(event) => setYear(event.target.value)}
            placeholder="facultatif"
            className={FIELD}
          />
        </label>
      </div>
      {Object.keys(errors).length > 0 && (
        <p className="text-label text-danger">{Object.values(errors)[0]}</p>
      )}
      <p className="text-label text-muted">
        L’année donne l’âge (« 35 ans ») ; sans elle, la date revient simplement chaque année.
      </p>
      <div className="flex gap-2">
        <Button type="submit" disabled={processing}>
          {date ? 'Enregistrer' : 'Ajouter'}
        </Button>
        {date && (
          <Button variant="ghost" onClick={onDone}>
            Annuler
          </Button>
        )}
      </div>
    </form>
  )
}

/**
 * One date: its day as a tile, what it is, when it comes back.
 */
function DateCard({ date }: { date: HouseholdDateRow }) {
  const [editing, setEditing] = useState(false)
  const Icon = KIND_ICONS[date.kind]
  const soon = date.daysUntil <= 7

  if (editing) {
    return (
      <li id={`date-${date.id}`} className="glass scroll-mt-6 p-4 sm:col-span-2">
        <DateForm date={date} onDone={() => setEditing(false)} />
      </li>
    )
  }
  return (
    <li
      id={`date-${date.id}`}
      className={cn(
        'group flex scroll-mt-6 items-center gap-3 rounded-card bg-surface/85 p-3 ring-1 transition-[box-shadow,transform] duration-200 ease-paper hover:-translate-y-0.5 hover:shadow-lift',
        soon ? 'ring-maison/40' : 'ring-border/70'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex w-14 shrink-0 flex-col items-center rounded-control py-1.5',
          soon
            ? 'page-hero hero-maison hero-flat shadow-md shadow-maison/30'
            : 'bg-maison-soft text-maison-ink'
        )}
      >
        <span className="text-xl leading-tight font-bold tabular-nums">{date.day}</span>
        <span className="text-[10px] font-semibold uppercase">{SHORT_MONTHS[date.month - 1]}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1.5">
          <Icon
            size={14}
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
            className="shrink-0 text-maison"
          />
          <span className="truncate text-sm font-semibold text-ink">{date.label}</span>
        </span>
        <span className="text-label text-muted">
          {householdDateKindLabels[date.kind]}
          {date.years !== null && ` · ${date.years} ans`} ·{' '}
          <span className={cn(soon && 'font-semibold text-maison-ink')}>
            {untilLabel(date.daysUntil)}
          </span>
        </span>
      </span>
      <button
        type="button"
        aria-label={`Modifier ${date.label}`}
        onClick={() => setEditing(true)}
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
      >
        <Pencil size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={`Retirer ${date.label}`}
        onClick={() => {
          if (window.confirm(`Retirer « ${date.label} » ?`)) {
            router.delete(urlFor('household_dates.destroy', { id: date.id }), {
              preserveScroll: true,
            })
          }
        }}
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
      >
        <Trash2 size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </button>
    </li>
  )
}

/**
 * « Dates »: the household's birthdays, anniversaries and celebrations,
 * by the month they come back in, the next ones first.
 */
export default function HouseholdDates({ dates }: InertiaProps<{ dates: HouseholdDateRow[] }>) {
  const groups: Array<{ key: string; title: string; dates: HouseholdDateRow[] }> = []
  const thisYear = new Date().getFullYear()
  for (const date of dates) {
    const key = date.nextOn.slice(0, 7)
    const [year, month] = key.split('-').map(Number)
    let group = groups.find((entry) => entry.key === key)
    if (!group) {
      const name = MONTHS[month - 1]
      group = {
        key,
        title: `${name.charAt(0).toUpperCase()}${name.slice(1)}${year === thisYear ? '' : ` ${year}`}`,
        dates: [],
      }
      groups.push(group)
    }
    group.dates.push(date)
  }
  const next = dates[0]

  return (
    <Page
      title="Dates"
      breadcrumb={
        <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5">
          <Link route="fiches.index" className="hover:underline">
            Fiches
          </Link>
          <ChevronRight size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Dates
        </nav>
      }
      description={
        next
          ? `Prochaine : ${next.label}${next.years !== null ? ` (${next.years} ans)` : ''}, ${untilLabel(next.daysUntil)}.`
          : 'Anniversaires, fêtes et dates à ne pas oublier, rappelés chaque année.'
      }
    >
      <Section title="Ajouter une date">
        <DateForm />
      </Section>

      {dates.length === 0 ? (
        <p className="glass px-4 py-8 text-center text-sm text-muted">
          Aucune date pour l’instant. Elles apparaîtront dans l’Agenda, dans votre calendrier et
          dans les rappels (quelques jours avant, la veille et le jour même).
        </p>
      ) : (
        groups.map((group) => (
          <section
            key={group.key}
            aria-labelledby={`month-${group.key}`}
            className="flex flex-col gap-2"
          >
            <h2 id={`month-${group.key}`} className="text-sm font-semibold text-maison-ink">
              {group.title}
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {group.dates.map((date) => (
                <DateCard key={date.id} date={date} />
              ))}
            </ul>
          </section>
        ))
      )}
    </Page>
  )
}

HouseholdDates.layout = [AppShell]
