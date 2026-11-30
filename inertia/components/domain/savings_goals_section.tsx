import { type FormEvent, useState } from 'react'
import { router } from '@inertiajs/react'
import { Minus, PiggyBank, Plus, Target, Trash2, Pencil, X } from 'lucide-react'
import { urlFor } from '~/client'
import Button from '~/components/ui/button'
import Section from '~/components/ui/section'
import { cn } from '~/lib/cn'
import { formatAmount, formatDate, formatMonthLong } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import type { SavingsGoalRow } from '#shared/types/budget'

const options = { preserveScroll: true }

const FIELD =
  'h-10 w-full min-w-0 rounded-control border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none'

function centsText(cents: number): string {
  const euros = cents / 100
  return Number.isInteger(euros) ? String(euros) : euros.toFixed(2).replace('.', ',')
}

/** A new goal, or the settings of one: what for, how much, by when. */
function GoalForm({ goal, onDone }: { goal?: SavingsGoalRow; onDone?: () => void }) {
  const [label, setLabel] = useState(goal?.label ?? '')
  const [target, setTarget] = useState(goal ? centsText(goal.targetCents) : '')
  const [month, setMonth] = useState(goal?.targetMonth ?? '')
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const payload = { label, target, targetMonth: month || null }
    const handlers = {
      ...options,
      onError: (found: Record<string, string>) => setError(Object.values(found)[0] ?? null),
      onSuccess: () => {
        setError(null)
        if (goal) onDone?.()
        else {
          setLabel('')
          setTarget('')
          setMonth('')
        }
      },
    }
    if (goal) router.put(urlFor('savings_goals.update', { id: goal.id }), payload, handlers)
    else router.post(urlFor('savings_goals.store'), payload, handlers)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem_11rem_auto] sm:items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Objectif</span>
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Vacances, nouvelle voiture…"
            required
            maxLength={120}
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Montant (€)</span>
          <input
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            inputMode="decimal"
            placeholder="2 000"
            required
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Pour (facultatif)</span>
          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className={FIELD}
          />
        </label>
        <div className="flex gap-1">
          <Button type="submit" variant={goal ? 'primary' : 'secondary'}>
            {goal ? 'Enregistrer' : 'Créer'}
          </Button>
          {goal && (
            <Button variant="ghost" onClick={onDone}>
              Annuler
            </Button>
          )}
        </div>
      </div>
      {error && <p className="text-label text-danger">{error}</p>}
    </form>
  )
}

/**
 * One goal: how far it is (gauge), what is left, the effort per month,
 * and setting money aside (or taking it back) in one go.
 */
function GoalCard({ goal }: { goal: SavingsGoalRow }) {
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const ratio = goal.targetCents > 0 ? Math.min(1, goal.savedCents / goal.targetCents) : 0

  const move = (withdraw: boolean) => (event: FormEvent) => {
    event.preventDefault()
    if (amount.trim() === '') return
    router.post(
      urlFor('savings_goals.entries.store', { id: goal.id }),
      { amount, withdraw },
      {
        ...options,
        onError: (found) => setError(Object.values(found)[0] ?? null),
        onSuccess: () => {
          setAmount('')
          setError(null)
        },
      }
    )
  }

  if (editing) {
    return (
      <li className="rounded-card bg-surface/85 p-4 ring-1 ring-border sm:col-span-2">
        <GoalForm goal={goal} onDone={() => setEditing(false)} />
      </li>
    )
  }

  return (
    <li
      className={cn(
        'group flex flex-col gap-3 rounded-card bg-surface/85 p-4 ring-1 transition-shadow hover:shadow-lift',
        goal.reached ? 'ring-success/40' : goal.late ? 'ring-warning-bar/50' : 'ring-border/70'
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-control text-white shadow-md dark:text-bg',
            goal.reached ? 'bg-success shadow-success/30' : 'bg-budget shadow-budget/30'
          )}
        >
          {goal.reached ? (
            <Target size={18} strokeWidth={ICON_STROKE} />
          ) : (
            <PiggyBank size={18} strokeWidth={ICON_STROKE} />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold text-ink">{goal.label}</span>
          <span className="text-label text-muted">
            {goal.targetMonth
              ? `pour ${formatMonthLong(goal.targetMonth).toLowerCase()}`
              : 'sans date'}
          </span>
        </div>
        <button
          type="button"
          aria-label={`Modifier l’objectif ${goal.label}`}
          onClick={() => setEditing(true)}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        >
          <Pencil size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Retirer l’objectif ${goal.label}`}
          onClick={() => {
            if (window.confirm(`Retirer l’objectif « ${goal.label} » ?`)) {
              router.delete(urlFor('savings_goals.destroy', { id: goal.id }), options)
            }
          }}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        >
          <Trash2 size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="flex items-baseline justify-between gap-2">
          <span className="text-xl font-bold tracking-tight text-ink tabular-nums">
            {formatAmount(goal.savedCents)}
          </span>
          <span className="text-label text-muted tabular-nums">
            sur {formatAmount(goal.targetCents)} · {Math.round(ratio * 100)} %
          </span>
        </p>
        <span
          role="img"
          aria-label={`${Math.round(ratio * 100)} % de l’objectif`}
          className="h-2.5 overflow-hidden rounded-full bg-callout"
        >
          <span
            className={cn(
              'block h-full rounded-full transition-[width] duration-700 ease-paper',
              goal.reached ? 'bg-success' : 'bg-linear-to-r from-budget to-auto'
            )}
            style={{ width: `${ratio * 100}%` }}
          />
        </span>
        <p
          className={cn(
            'text-label',
            goal.reached ? 'font-semibold text-success' : goal.late ? 'text-warning' : 'text-ink'
          )}
        >
          {goal.reached
            ? 'Objectif atteint'
            : goal.late
              ? `Reste ${formatAmount(goal.leftCents)} : la date est passée`
              : goal.monthlyCents !== null
                ? `Reste ${formatAmount(goal.leftCents)} · ${formatAmount(goal.monthlyCents)} par mois pendant ${goal.monthsLeft} mois`
                : `Reste ${formatAmount(goal.leftCents)}`}
        </p>
      </div>

      <form onSubmit={move(false)} className="flex flex-col gap-1.5">
        <div className="flex flex-wrap gap-2">
          <label htmlFor={`goal-${goal.id}-amount`} className="sr-only">
            Montant
          </label>
          <input
            id={`goal-${goal.id}-amount`}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            placeholder={goal.monthlyCents ? centsText(goal.monthlyCents) : 'Montant'}
            className={cn(FIELD, 'h-9 w-auto min-w-24 flex-1')}
          />
          <Button type="submit" variant="secondary" size="sm" className="h-9 shrink-0">
            <Plus size={14} strokeWidth={2} aria-hidden="true" />
            Mettre de côté
          </Button>
          {goal.savedCents > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 shrink-0"
              onClick={move(true)}
              title="Reprendre de l’argent de cet objectif"
            >
              <Minus size={14} strokeWidth={2} aria-hidden="true" />
              Reprendre
            </Button>
          )}
        </div>
        {error && <p className="text-label text-danger">{error}</p>}
      </form>

      {goal.entries.length > 0 && (
        <ul
          className="flex flex-col gap-0.5 border-t border-border/70 pt-2"
          aria-label="Derniers mouvements"
        >
          {goal.entries.slice(0, 3).map((entry) => (
            <li key={entry.id} className="group/entry flex items-center gap-2 text-label">
              <span className="w-20 shrink-0 text-muted tabular-nums">
                {formatDate(entry.occurredOn)}
              </span>
              <span
                className={cn(
                  'flex-1 font-medium tabular-nums',
                  entry.amountCents < 0 ? 'text-warning' : 'text-success'
                )}
              >
                {entry.amountCents < 0 ? '−' : '+'}
                {formatAmount(Math.abs(entry.amountCents))}
              </span>
              <button
                type="button"
                aria-label={`Annuler ce mouvement de ${formatAmount(Math.abs(entry.amountCents))}`}
                onClick={() =>
                  router.delete(
                    urlFor('savings_goals.entries.destroy', { id: goal.id, entryId: entry.id }),
                    options
                  )
                }
                className="grid size-7 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-danger sm:opacity-0 sm:group-hover/entry:opacity-100 sm:focus:opacity-100"
              >
                <X size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

/**
 * « Objectifs d'épargne »: what each goal asks per month, and in all.
 */
export default function SavingsGoalsSection({
  goals,
  className,
}: {
  goals: SavingsGoalRow[]
  className?: string
}) {
  const monthly = goals.reduce((total, goal) => total + (goal.monthlyCents ?? 0), 0)
  return (
    <div id="objectifs" className={cn('scroll-mt-6', className)}>
      <Section title="Objectifs d’épargne">
        <p className="-mt-1 text-label text-muted">
          {goals.length === 0
            ? 'Vacances, voiture, coussin de sécurité : fixez un montant (et un mois si vous voulez) et notez ce que vous mettez de côté. Paper dit combien mettre chaque mois.'
            : monthly > 0
              ? `${formatAmount(monthly)} à mettre de côté par mois, en tout, pour tenir les dates.`
              : 'Ce que vous avez mis de côté pour chaque projet.'}
        </p>
        {goals.length > 0 && (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} />
            ))}
          </ul>
        )}
        <GoalForm />
      </Section>
    </div>
  )
}
