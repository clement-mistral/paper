import { type ReactNode, useState } from 'react'
import { router } from '@inertiajs/react'
import { Form } from '@adonisjs/inertia/react'
import { Check, CircleCheck, Flame, Lock, Pencil, Repeat, X } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import AmountCell from '~/components/domain/amount_cell'
import TransactionDialog from '~/components/domain/transaction_dialog'
import StreakCalendar from '~/components/domain/streak_calendar'
import Button from '~/components/ui/button'
import DomainTag from '~/components/ui/domain_tag'
import Page, { HeroLights } from '~/components/ui/page'
import Section from '~/components/ui/section'
import ProgressRing from '~/components/ui/progress_ring'
import { cn } from '~/lib/cn'
import { formatAmount, formatLongDate, todayIso } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import { mealOutcomeLabels, slotLabels } from '~/lib/labels'
import type { MealOutcome, MealPlanRow } from '#shared/types/menu'
import type { DailyReview, Mood, ReviewSection, Streak } from '#shared/types/routine'
import type { TransactionRow } from '#shared/types/budget'
import type { BudgetOptions } from '#shared/types/maison'
import type { InertiaProps } from '~/types'
import MedicationBadge from '~/components/domain/medication_badge'

const MOOD_LABELS: Record<Mood, string> = {
  1: 'Difficile',
  2: 'Moyenne',
  3: 'Correcte',
  4: 'Bonne',
  5: 'Excellente',
}

/** Literal classes, for Tailwind: from a hard day to an excellent one. */
const MOOD_TONES: Record<Mood, { bar: string; chosen: string }> = {
  1: { bar: 'bg-danger', chosen: 'bg-danger text-white shadow-danger/30 dark:text-bg' },
  2: { bar: 'bg-warning-bar', chosen: 'bg-warning-bar text-[#3d2600] shadow-warning-bar/30' },
  3: { bar: 'bg-accent', chosen: 'bg-accent text-on-accent shadow-accent/30' },
  4: { bar: 'bg-budget', chosen: 'bg-budget-ink text-white shadow-budget/30 dark:text-bg' },
  5: { bar: 'bg-maison', chosen: 'bg-maison-ink text-white shadow-maison/30 dark:text-bg' },
}

const OUTCOME_LABELS = mealOutcomeLabels

const SECTION_LABELS: Record<ReviewSection, string> = {
  money: 'confirmer l’argent du jour',
  tasks: 'trier les tâches',
  meals: 'dire ce qui a été mangé',
}

const options = { preserveScroll: true }

/**
 * A step of the review, with its done state.
 */
const STEPS = [
  { id: 'etape-argent', label: 'Argent' },
  { id: 'etape-taches', label: 'Tâches' },
  { id: 'etape-repas', label: 'Repas' },
  { id: 'etape-humeur', label: 'Humeur' },
] as const

function Step({
  index,
  title,
  done,
  children,
}: {
  index: number
  title: string
  done: boolean
  children: ReactNode
}) {
  return (
    <section
      id={STEPS[index - 1].id}
      aria-labelledby={`${STEPS[index - 1].id}-title`}
      className={cn(
        'flex h-full scroll-mt-6 flex-col gap-3 rounded-panel bg-surface/80 p-4 shadow-card ring-1 backdrop-blur-xl transition-shadow duration-300 sm:p-5 [&>ul>li:last-child]:border-b-0',
        done ? 'ring-success/35' : 'ring-border/70'
      )}
    >
      <header className="flex items-center gap-3">
        <span
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-control text-sm font-bold shadow-lg transition-colors duration-300',
            done
              ? 'bg-success text-white shadow-success/30 dark:text-bg'
              : 'page-hero hero-mixed hero-flat shadow-maison/30'
          )}
          aria-hidden="true"
        >
          {done ? <Check size={17} strokeWidth={2.6} /> : index}
        </span>
        <h2 id={`${STEPS[index - 1].id}-title`} className="text-lg font-semibold">
          {title}
        </h2>
        {done && (
          <span className="ml-auto rounded-full bg-success-soft px-2.5 py-0.5 text-label font-semibold text-success">
            fait
          </span>
        )}
      </header>
      {children}
    </section>
  )
}

function Money({ review, budget }: { review: DailyReview; budget: BudgetOptions }) {
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<TransactionRow | null>(null)
  const pencil = (row: TransactionRow, label: string) =>
    review.open &&
    row.editing !== 'none' && (
      <button
        type="button"
        aria-label={`${label} « ${row.label} »`}
        title={label}
        onClick={() => setEditing(row)}
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-ink"
      >
        <Pencil size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
      </button>
    )
  return (
    <Step index={1} title="Argent du jour" done={review.moneyConfirmed}>
      {review.incomes.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-card bg-success-soft/60 p-3 ring-1 ring-success/20">
          <p className="text-label font-semibold text-success">
            Entré aujourd’hui : vérifiez le montant
          </p>
          <ul className="flex flex-col">
            {review.incomes.map((row) => (
              <li key={row.id} className="flex min-h-9 items-center gap-3">
                <span className="min-w-0 flex-1 truncate text-sm">{row.label}</span>
                {row.account && (
                  <span className="hidden text-label text-muted sm:inline">{row.account.name}</span>
                )}
                <AmountCell cents={row.amountCents} />
                {pencil(row, 'Corriger')}
              </li>
            ))}
          </ul>
        </div>
      )}
      {review.expenses.length === 0 ? (
        <p className="text-sm text-muted">Aucune dépense enregistrée ce jour.</p>
      ) : (
        <ul className="flex flex-col">
          {review.expenses.map((row) => (
            <li key={row.id} className="flex min-h-9 items-center gap-3 border-b border-border">
              <span className="flex-1 text-sm">{row.label}</span>
              {row.envelope && <span className="text-label text-muted">{row.envelope.name}</span>}
              <DomainTag domain={row.domain} className="hidden sm:inline-flex" />
              <AmountCell cents={row.amountCents} />
              {pencil(row, 'Modifier')}
            </li>
          ))}
          <li className="flex min-h-9 items-center justify-between text-sm font-medium">
            <span>Total</span>
            <span>{formatAmount(review.spentCents)}</span>
          </li>
        </ul>
      )}

      {review.open && (
        <>
          <Form
            route="reviews.expense"
            routeParams={{ day: review.day }}
            options={options}
            onSuccess={() => setText('')}
            className="flex gap-2"
          >
            {({ processing }) => (
              <>
                <label htmlFor="review-expense" className="sr-only">
                  Ajouter une dépense oubliée
                </label>
                <input
                  id="review-expense"
                  name="text"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Une dépense oubliée ? « boulangerie 3,20 »"
                  autoComplete="off"
                  className="h-9 min-w-0 flex-1 rounded-control border border-border bg-surface px-2.5 text-sm placeholder:text-muted/70 focus:border-accent focus:outline-none"
                />
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={processing || text.trim() === ''}
                >
                  Ajouter
                </Button>
              </>
            )}
          </Form>
          {!review.moneyConfirmed && (
            <div>
              <Button
                variant="secondary"
                onClick={() =>
                  router.post(urlFor('reviews.money', { day: review.day }), {}, options)
                }
              >
                <Check size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
                C’est tout pour aujourd’hui
              </Button>
            </div>
          )}
        </>
      )}
      <TransactionDialog transaction={editing} options={budget} onClose={() => setEditing(null)} />
    </Step>
  )
}

function Tasks({ review }: { review: DailyReview }) {
  const act = (id: number, action: 'done' | 'tomorrow' | 'later' | 'cancel') =>
    router.post(urlFor('reviews.task', { day: review.day, id }), { action }, options)

  const { open, closed } = review.tasks
  return (
    <Step index={2} title="Tâches" done={open.length === 0}>
      {open.length === 0 && closed.length === 0 && (
        <p className="text-sm text-muted">Rien n’était prévu.</p>
      )}
      <ul className="flex flex-col">
        {open.map((task) => (
          <li
            key={task.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border py-2"
          >
            <span className="min-w-0 flex-1 text-sm">
              {task.title}
              {task.overdue && <span className="ml-2 text-label text-danger">en retard</span>}
            </span>
            {review.open && (
              <span className="flex flex-wrap gap-1">
                <Button
                  size="sm"
                  variant="secondary"
                  className="text-success hover:border-success/40 hover:bg-success-soft"
                  onClick={() => act(task.id, 'done')}
                >
                  <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                  Fait
                </Button>
                <Button size="sm" variant="secondary" onClick={() => act(task.id, 'tomorrow')}>
                  Demain
                </Button>
                <Button size="sm" variant="ghost" onClick={() => act(task.id, 'later')}>
                  Plus tard
                </Button>
                <Button size="sm" variant="ghost" onClick={() => act(task.id, 'cancel')}>
                  Abandonner
                </Button>
              </span>
            )}
          </li>
        ))}
        {closed.map((task) => (
          <li key={task.id} className="flex min-h-9 items-center gap-3 border-b border-border">
            {task.cancelled ? (
              <X size={15} strokeWidth={ICON_STROKE} aria-hidden="true" className="text-muted" />
            ) : (
              <Check
                size={15}
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
                className="text-success"
              />
            )}
            <span className="flex-1 text-sm text-muted line-through">{task.title}</span>
            <span className="text-label text-muted">{task.cancelled ? 'abandonnée' : 'faite'}</span>
          </li>
        ))}
      </ul>
    </Step>
  )
}

function MealRow({ day, meal, open }: { day: string; meal: MealPlanRow; open: boolean }) {
  const [eatingOut, setEatingOut] = useState(false)
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState('')
  const set = (outcome: MealOutcome, extra: Record<string, string> = {}) =>
    router.post(
      urlFor('reviews.meal', { day, id: meal.id }),
      { outcome, ...extra },
      {
        ...options,
        onSuccess: () => {
          setEatingOut(false)
          setEditing(false)
        },
      }
    )

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border py-2">
      <span className="min-w-0 flex-1 text-sm">
        <span className="text-muted">{slotLabels[meal.slot]} · </span>
        {meal.recipe.name}
      </span>
      {meal.outcome && !editing ? (
        <span className="flex items-center gap-2 text-label text-muted">
          {OUTCOME_LABELS[meal.outcome]}
          {open && (
            <button type="button" className="underline" onClick={() => setEditing(true)}>
              Modifier
            </button>
          )}
        </span>
      ) : open && eatingOut ? (
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            set('eaten_out', amount.trim() ? { amount } : {})
          }}
        >
          <label htmlFor={`meal-amount-${meal.id}`} className="sr-only">
            Montant
          </label>
          <input
            id={`meal-amount-${meal.id}`}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            placeholder="Montant (€)"
            autoFocus
            className="h-8 w-28 rounded-control border border-border px-2 text-sm focus:border-accent focus:outline-none"
          />
          <Button size="sm" type="submit">
            Valider
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEatingOut(false)}>
            Annuler
          </Button>
        </form>
      ) : (
        open && (
          <span className="flex flex-wrap gap-1">
            <Button
              size="sm"
              variant="secondary"
              className="text-success hover:border-success/40 hover:bg-success-soft"
              onClick={() => set('cooked')}
            >
              <Check size={14} strokeWidth={2.2} aria-hidden="true" />
              Cuisiné
            </Button>
            <Button size="sm" variant="secondary" onClick={() => set('other')}>
              Autre chose
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setEatingOut(true)}>
              Mangé dehors
            </Button>
          </span>
        )
      )}
    </li>
  )
}

function Meals({ review }: { review: DailyReview }) {
  const done = review.meals.every((meal) => meal.outcome !== null)
  return (
    <Step index={3} title="Repas" done={done}>
      {review.meals.length === 0 ? (
        <p className="text-sm text-muted">Aucun repas planifié.</p>
      ) : (
        <ul className="flex flex-col">
          {review.meals.map((meal) => (
            <MealRow key={meal.id} day={review.day} meal={meal} open={review.open} />
          ))}
        </ul>
      )}
    </Step>
  )
}

function Habits({
  review,
  habits,
}: {
  review: DailyReview
  habits: Array<{ id: number; name: string }>
}) {
  const [managing, setManaging] = useState(false)
  const [name, setName] = useState('')
  const [note, setNote] = useState(review.note ?? '')

  const saveJournal = (mood: Mood | null) =>
    router.put(urlFor('reviews.journal', { day: review.day }), { mood, note }, options)

  return (
    <Step index={4} title="Habitudes et humeur" done={review.mood !== null}>
      <div className="flex flex-col gap-1">
        {review.habits.length === 0 && !managing && (
          <p className="text-sm text-muted">
            Aucune habitude suivie. Ajoutez-en (sport, lecture…) pour les cocher chaque jour.
          </p>
        )}
        {review.habits.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Habitudes">
            {review.habits.map((habit) => (
              <li key={habit.id}>
                <button
                  type="button"
                  aria-pressed={habit.done}
                  disabled={!review.open}
                  onClick={() =>
                    router.post(
                      urlFor('reviews.habit', { day: review.day, id: habit.id }),
                      {},
                      options
                    )
                  }
                  className={cn(
                    'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-[background-color,color,transform] duration-200 ease-paper active:scale-95 disabled:cursor-default',
                    habit.done
                      ? 'bg-accent text-on-accent shadow-md shadow-accent/30'
                      : 'bg-surface text-ink ring-1 ring-border hover:ring-accent/50'
                  )}
                >
                  {habit.done ? (
                    <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                  ) : (
                    <Repeat size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
                  )}
                  {habit.name}
                  {habit.medication && <MedicationBadge medication={habit.medication} />}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div>
          <Button size="sm" variant="ghost" onClick={() => setManaging((value) => !value)}>
            {managing ? 'Terminé' : 'Gérer les habitudes'}
          </Button>
        </div>
        {managing && (
          <div className="flex flex-col gap-2 rounded-card bg-callout p-3">
            {habits.map((habit) => (
              <div key={habit.id} className="flex items-center justify-between gap-2 text-sm">
                {habit.name}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => router.delete(urlFor('habits.archive', { id: habit.id }), options)}
                >
                  Retirer
                </Button>
              </div>
            ))}
            <Form
              route="habits.store"
              options={options}
              onSuccess={() => setName('')}
              className="flex gap-2"
            >
              <label htmlFor="habit-name" className="sr-only">
                Nouvelle habitude
              </label>
              <input
                id="habit-name"
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Nouvelle habitude"
                className="h-8 min-w-0 flex-1 rounded-control border border-border bg-surface px-2 text-sm focus:border-accent focus:outline-none"
              />
              <Button size="sm" type="submit" variant="secondary" disabled={name.trim() === ''}>
                Ajouter
              </Button>
            </Form>
          </div>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label text-muted">Comment s’est passée la journée ?</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {([1, 2, 3, 4, 5] as const).map((mood) => {
            const chosen = review.mood === mood
            return (
              <button
                key={mood}
                type="button"
                aria-pressed={chosen}
                disabled={!review.open}
                onClick={() => saveJournal(mood)}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-1.5 rounded-card px-1 py-2.5 text-label transition-[background-color,box-shadow,transform] duration-200 ease-paper active:scale-95 disabled:cursor-default',
                  chosen
                    ? cn('shadow-lg', MOOD_TONES[mood].chosen)
                    : 'bg-surface text-ink ring-1 ring-border hover:-translate-y-0.5'
                )}
              >
                <span aria-hidden="true" className="flex h-5 items-end gap-0.5">
                  {[1, 2, 3, 4, 5].map((level) => (
                    <span
                      key={level}
                      className={cn(
                        'w-1 rounded-full',
                        level <= mood
                          ? chosen
                            ? 'bg-current'
                            : MOOD_TONES[mood].bar
                          : chosen
                            ? 'bg-current opacity-30'
                            : 'bg-border'
                      )}
                      style={{ height: `${level * 4}px` }}
                    />
                  ))}
                </span>
                <span className={cn('leading-tight', chosen && 'font-semibold')}>
                  {MOOD_LABELS[mood]}
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="review-note" className="text-label text-muted">
          Une note sur la journée (facultatif)
        </label>
        <textarea
          id="review-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          onBlur={() => note !== (review.note ?? '') && saveJournal(review.mood)}
          disabled={!review.open}
          rows={3}
          className="rounded-control border border-border bg-surface px-2.5 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>
    </Step>
  )
}

/**
 * Where the review stands: steps done (ring and stepper), what is left,
 * the deadline.
 */
function ReviewHero({ review, className }: { review: DailyReview; className?: string }) {
  const steps = 3
  const done = steps - review.pending.length
  const isToday = review.day === todayIso()
  const stepDone = [
    review.moneyConfirmed,
    review.tasks.open.length === 0,
    review.meals.every((meal) => meal.outcome !== null),
    review.mood !== null,
  ]
  return (
    <section
      aria-label="Avancement du bilan"
      className={cn('page-hero hero-mixed flex flex-col gap-5 rounded-hero p-5 sm:p-7', className)}
    >
      <HeroLights />
      <div className="flex flex-wrap items-center gap-5">
        <ProgressRing value={review.completed ? 1 : done / steps}>
          {review.completed ? (
            <Check size={30} strokeWidth={2.6} aria-hidden="true" />
          ) : review.open ? (
            <span className="text-xl font-bold tabular-nums">
              {done}
              <span className="text-sm font-medium text-white/80">/{steps}</span>
            </span>
          ) : (
            <Lock size={24} strokeWidth={2} aria-hidden="true" />
          )}
        </ProgressRing>
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-white/85 uppercase">
            {isToday ? 'Bilan du jour' : 'Bilan d’hier'}
          </p>
          <p className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            {review.completed
              ? 'Journée validée'
              : !review.open
                ? 'Bilan verrouillé'
                : review.pending.length === 0
                  ? 'Prêt à valider'
                  : `Encore ${review.pending.length} étape${review.pending.length > 1 ? 's' : ''}`}
          </p>
          <p className="mt-1 text-sm text-white/90">
            {review.completed
              ? `${formatAmount(review.spentCents)} suivis · ${review.tasks.closed.filter((t) => !t.cancelled).length} tâche(s) faite(s) · à demain soir.`
              : !review.open
                ? 'Le bilan d’un jour se fait jusqu’au lendemain midi.'
                : `Deux minutes : argent, tâches, repas. À faire avant ${isToday ? 'demain midi' : 'midi'}.`}
          </p>
        </div>
      </div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((step, index) => (
          <li key={step.id}>
            <a
              href={`#${step.id}`}
              className={cn(
                'flex h-10 items-center gap-2 rounded-full px-3 text-label font-semibold transition-[background-color,transform] duration-200 hover:-translate-y-0.5',
                stepDone[index]
                  ? 'bg-white text-on-accent shadow-md'
                  : 'bg-black/15 text-white hover:bg-white/15'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-6 shrink-0 place-items-center rounded-full text-[11px]',
                  stepDone[index] ? 'bg-success text-white' : 'ring-1 ring-white/50'
                )}
              >
                {stepDone[index] ? <Check size={13} strokeWidth={3} /> : index + 1}
              </span>
              {step.label}
              <span className="sr-only">{stepDone[index] ? ' : fait' : ' : à faire'}</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  )
}

/**
 * The streak: days in a row, the record, and the last two weeks.
 */
function StreakTile({ streak, className }: { streak: Streak; className?: string }) {
  const recent = streak.days.slice(-14)
  return (
    <section
      aria-label="Série"
      className={cn(
        'flex flex-col gap-4 rounded-panel bg-linear-to-br from-accent-soft to-surface/70 p-5 shadow-card ring-1 ring-accent/20 backdrop-blur-xl',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-label text-accent-ink">Série</p>
          <p className="text-4xl font-bold tracking-tight tabular-nums">
            {streak.current}
            <span className="ml-1.5 text-base font-medium text-muted">
              jour{streak.current > 1 ? 's' : ''} de suite
            </span>
          </p>
          <p className="text-label text-muted">record : {streak.best}</p>
        </div>
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-control bg-accent text-on-accent shadow-lg shadow-accent/40"
        >
          <Flame size={22} strokeWidth={2} />
        </span>
      </div>
      <div>
        <p className="mb-1.5 text-label text-muted">Les 14 derniers jours</p>
        <ol
          className="flex gap-1"
          aria-label={`${recent.filter((day) => day.completed).length} journées validées sur les 14 dernières`}
        >
          {recent.map((day) => (
            <li
              key={day.day}
              title={formatLongDate(day.day)}
              className={cn(
                'h-7 flex-1 rounded-md',
                day.completed ? 'bg-accent shadow-sm shadow-accent/30' : 'bg-hover'
              )}
            />
          ))}
        </ol>
      </div>
    </section>
  )
}

/**
 * « Bilan du jour »: where it stands and the streak, the four steps in a
 * grid, the validation always at hand, then six months of streak.
 */
export default function Review({
  review,
  streak,
  habits,
  options: budget,
}: InertiaProps<{
  review: DailyReview
  streak: Streak
  habits: Array<{ id: number; name: string }>
  options: BudgetOptions
}>) {
  const isToday = review.day === todayIso()

  return (
    <Page
      bare
      wide
      title={isToday ? 'Bilan du jour' : 'Bilan d’hier'}
      description={formatLongDate(review.day)}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ReviewHero review={review} className="lg:col-span-8" />
        <StreakTile streak={streak} className="lg:col-span-4" />

        <div className="min-w-0 lg:col-span-6">
          <Money review={review} budget={budget} />
        </div>
        <div className="min-w-0 lg:col-span-6">
          <Tasks review={review} />
        </div>
        <div className="min-w-0 lg:col-span-6">
          <Meals review={review} />
        </div>
        <div className="min-w-0 lg:col-span-6">
          <Habits review={review} habits={habits} />
        </div>
      </div>

      {review.open && !review.completed && (
        <div className="glass sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 flex flex-wrap items-center justify-between gap-3 p-3 pl-5 md:bottom-4">
          <p className="min-w-0 text-sm" aria-live="polite">
            {review.pending.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-success">
                <CircleCheck size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
                Tout est trié : la journée peut être validée.
              </span>
            ) : (
              <>
                <span className="text-muted">Encore : </span>
                {review.pending.map((section) => SECTION_LABELS[section]).join(', ')}
              </>
            )}
          </p>
          <Button
            disabled={review.pending.length > 0}
            onClick={() =>
              router.post(urlFor('reviews.complete', { day: review.day }), {}, options)
            }
          >
            <Check size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Valider la journée
          </Button>
        </div>
      )}

      <Section title="Six mois de bilans">
        <StreakCalendar streak={streak} />
      </Section>
    </Page>
  )
}

Review.layout = [AppShell]
