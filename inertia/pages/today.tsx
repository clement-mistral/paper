import { type ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import {
  AlarmClock,
  ArrowRight,
  Check,
  ChefHat,
  Newspaper,
  Pill,
  ShoppingBasket,
  Sunrise,
  Wallet,
} from 'lucide-react'
import { buttonClasses } from '~/components/ui/button'
import AppShell from '~/layouts/app_shell'
import DayHero from '~/components/today/day_hero'
import ItemCard from '~/components/today/item_card'
import Page from '~/components/ui/page'
import StatTile from '~/components/ui/stat_tile'
import { urlFor } from '~/client'
import { cn } from '~/lib/cn'
import { domainMeta } from '~/lib/domains'
import { formatAmount, formatDuration, formatLongDate, todayIso } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import type { AgendaItem, TodayOverview } from '#shared/types/agenda'
import type { InertiaProps } from '~/types'
import type { MealSuggestion } from '#shared/types/menu'
import type { HabitRow } from '#shared/types/routine'
import type { MedicationRow } from '#shared/types/sante'

/** Literal classes, for Tailwind to see them. */
const dots = {
  budget: 'bg-budget',
  maison: 'bg-maison',
  auto: 'bg-auto',
  menu: 'bg-menu',
  sante: 'bg-sante',
} as const

/**
 * « Bonjour, Camille » until 18:00, « Bonsoir » after: the first name of
 * the person, or no name when the account has none.
 */
function greeting(fullName: string | null | undefined, at: Date = new Date()): string {
  const hello = at.getHours() >= 18 || at.getHours() < 5 ? 'Bonsoir' : 'Bonjour'
  const firstName = fullName?.trim().split(/\s+/)[0]
  return firstName ? `${hello}, ${firstName}` : hello
}

/**
 * A tile of the dashboard: a white surface with a title and an optional
 * link in its corner.
 */
function Tile({
  title,
  icon,
  action,
  className,
  children,
}: {
  title: string
  icon?: ReactNode
  action?: { label: string; href: string }
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={cn(
        'flex flex-col gap-4 rounded-panel bg-surface/80 p-5 shadow-card ring-1 ring-border/70 backdrop-blur-xl',
        className
      )}
    >
      <header className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {icon}
          {title}
        </h2>
        {action && (
          <Link
            href={action.href}
            className="group inline-flex items-center gap-1 text-label text-muted transition-colors hover:text-ink"
          >
            {action.label}
            <ArrowRight
              size={14}
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        )}
      </header>
      {children}
    </section>
  )
}

/**
 * What is to be done: overdue first, then the day's tasks and dated
 * items as cards, and the tasks without a date as chips below.
 */
function Board({
  overdue,
  today,
  someday,
  className,
}: {
  overdue: AgendaItem[]
  today: AgendaItem[]
  someday: AgendaItem[]
  className?: string
}) {
  const empty = overdue.length === 0 && today.length === 0
  return (
    <Tile
      title="Au programme"
      action={{ label: 'Agenda', href: urlFor('agenda') }}
      className={className}
    >
      {empty ? (
        <div className="grid place-items-center gap-1 rounded-card border-2 border-dashed border-border px-4 py-8 text-center">
          <p className="text-sm font-medium">Rien de prévu aujourd’hui</p>
          <p className="text-label text-muted">
            Avec Ctrl K : « appeler le plombier 14h », « carbonara ce soir ».
          </p>
        </div>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {overdue.map((item) => (
            <ItemCard key={item.key} item={item} late />
          ))}
          {today.map((item) => (
            <ItemCard key={item.key} item={item} />
          ))}
        </ul>
      )}
      {someday.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
            Sans date
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {someday.slice(0, 8).map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="inline-flex h-8 items-center gap-2 rounded-full bg-callout px-3 text-label transition-colors hover:bg-hover"
                >
                  <span
                    aria-hidden="true"
                    className={cn('size-2 rounded-full', dots[item.domain])}
                  />
                  {item.title}
                </Link>
              </li>
            ))}
            {someday.length > 8 && (
              <li>
                <Link
                  route="lists"
                  className="inline-flex h-8 items-center rounded-full px-3 text-label text-muted hover:text-ink"
                >
                  +{someday.length - 8}
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}
    </Tile>
  )
}

/**
 * Tonight: the meals of the day when there are, otherwise three ideas
 * planned in one click.
 */
function Tonight({ meals, ideas }: { meals: AgendaItem[]; ideas: MealSuggestion[] }) {
  return (
    <section className="relative flex flex-col gap-3 overflow-hidden rounded-panel bg-linear-to-br from-menu-soft to-menu-soft/40 p-5 shadow-card ring-1 ring-menu/25 backdrop-blur-xl">
      <ChefHat
        aria-hidden="true"
        strokeWidth={1.2}
        className="pointer-events-none absolute -right-4 -bottom-5 size-28 text-menu/15"
      />
      <h2 className="flex items-center gap-2 text-base font-semibold text-menu-ink">
        <span className="grid size-7 place-items-center rounded-control bg-menu text-white">
          <ChefHat size={15} strokeWidth={2} aria-hidden="true" />
        </span>
        {meals.length > 0 ? 'Au menu' : 'Ce soir ?'}
      </h2>
      {meals.length > 0 ? (
        <ul className="relative flex flex-col gap-2">
          {meals.map((meal) => (
            <li key={meal.key}>
              <Link href={meal.href} className="group flex flex-col">
                <span className="text-xl font-bold tracking-tight group-hover:underline">
                  {meal.title}
                </span>
                <span className="text-label text-menu-ink">
                  {[meal.time?.replace(':', 'h'), meal.detail].filter(Boolean).join(' · ')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : ideas.length > 0 ? (
        <ul className="relative flex flex-col gap-1.5">
          {ideas.map((idea) => (
            <li
              key={idea.recipe.id}
              className="flex items-center gap-2 rounded-control bg-surface/80 py-1.5 pr-1.5 pl-3"
            >
              <Link
                route="recipes.show"
                routeParams={{ id: idea.recipe.id }}
                className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
              >
                {idea.recipe.name}
              </Link>
              {idea.recipe.totalMinutes !== null && (
                <span className="text-label text-muted">
                  {formatDuration(idea.recipe.totalMinutes)}
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  router.post(
                    urlFor('recipes.plan', { id: idea.recipe.id }),
                    { plannedOn: todayIso(), slot: 'dinner', servings: idea.recipe.servings },
                    { preserveScroll: true }
                  )
                }
                className="h-7 cursor-pointer rounded-full bg-surface px-2.5 text-label font-semibold text-menu-ink ring-1 ring-menu/40 transition-[background-color,transform] hover:bg-menu-soft active:scale-95"
              >
                Ce soir
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Link route="meals.week" className="relative text-sm text-menu-ink hover:underline">
          Prévoir les repas de la semaine
        </Link>
      )}
    </section>
  )
}

/**
 * Tomorrow at a glance: a dot of its domain, the time, the title.
 */
/** « reste 3 jours », « reste 1 jour », « plus de stock ». */
function runOutLabel(daysLeft: number): string {
  if (daysLeft === 0) return 'plus de stock'
  return `reste ${daysLeft} jour${daysLeft > 1 ? 's' : ''}`
}

/**
 * The medications to restock soon (Santé): days left, and where to go,
 * the pharmacy or the doctor for a new prescription. Only when one needs
 * it.
 */
function Medications({ medications }: { medications: MedicationRow[] }) {
  return (
    <section className="relative flex flex-col gap-3 overflow-hidden rounded-panel bg-linear-to-br from-sante-soft to-sante-soft/40 p-5 shadow-card ring-1 ring-sante/25 backdrop-blur-xl">
      <Pill
        aria-hidden="true"
        strokeWidth={1.2}
        className="pointer-events-none absolute -right-4 -bottom-5 size-28 text-sante/15"
      />
      <h2 className="flex items-center gap-2 text-base font-semibold text-sante-ink">
        <span className="grid size-7 place-items-center rounded-control bg-sante text-white">
          <Pill size={15} strokeWidth={2} aria-hidden="true" />
        </span>
        Médicaments
      </h2>
      <ul className="relative flex flex-col gap-2.5">
        {medications.map((medication) => (
          <li key={medication.id}>
            <Link route="medications.index" className="group flex flex-col">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold group-hover:underline">
                  {medication.name}
                </span>
                <span
                  className={cn(
                    'shrink-0 text-label font-semibold tabular-nums',
                    medication.status === 'out' ? 'text-danger' : 'text-warning'
                  )}
                >
                  {runOutLabel(medication.daysLeft)}
                </span>
              </span>
              <span className="text-label text-sante-ink">
                {medication.next === 'doctor'
                  ? 'Rendez-vous chez le médecin pour l’ordonnance'
                  : 'Passer à la pharmacie'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Tomorrow({ items }: { items: AgendaItem[] }) {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return (
    <Tile
      title="Demain"
      icon={
        <span className="grid size-7 place-items-center rounded-control bg-auto text-white">
          <Sunrise size={15} strokeWidth={2} aria-hidden="true" />
        </span>
      }
    >
      <p className="-mt-2 text-label text-muted">{formatLongDate(tomorrow)}</p>
      {items.length === 0 ? (
        <p className="text-sm text-muted">Journée libre.</p>
      ) : (
        <ol className="relative flex flex-col gap-3 border-l-2 border-border pl-4">
          {items.slice(0, 5).map((item) => (
            <li key={item.key} className="relative flex items-baseline gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-1.5 -left-[22px] size-2.5 rounded-full ring-2 ring-surface',
                  dots[item.domain]
                )}
              />
              <span className="w-10 shrink-0 text-label text-muted tabular-nums">
                {item.time?.replace(':', 'h') ?? '—'}
              </span>
              <Link href={item.href} className="min-w-0 truncate text-sm hover:underline">
                {item.title}
              </Link>
              <span className={cn('ml-auto text-label', domainMeta[item.domain].ink)}>
                {domainMeta[item.domain].label}
              </span>
            </li>
          ))}
          {items.length > 5 && (
            <li className="text-label text-muted">et {items.length - 5} de plus</li>
          )}
        </ol>
      )}
    </Tile>
  )
}

export default function Today({
  overview,
  dinnerIdeas,
  budgetLeftCents,
  habits,
  medications,
  routine,
  user,
}: InertiaProps<{
  overview: TodayOverview
  dinnerIdeas: MealSuggestion[]
  budgetLeftCents: number | null
  habits: HabitRow[]
  medications: MedicationRow[]
}>) {
  const meals = overview.today.filter((item) => item.kind === 'meal')
  const others = overview.today.filter((item) => item.kind !== 'meal')
  const late = overview.overdue.length

  return (
    <Page
      wide
      bare
      title="Aujourd’hui"
      heading={greeting(user?.fullName)}
      description={formatLongDate(new Date())}
      actions={
        <Link
          route={routine?.evening ? 'newspapers.tomorrow' : 'newspapers.current'}
          className={buttonClasses('secondary')}
        >
          <Newspaper size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
          {routine?.evening ? 'Journal de demain' : 'Journal du jour'}
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <DayHero
          items={overview.today}
          overdue={overview.overdue}
          habits={habits}
          routine={routine}
          className="lg:col-span-8"
        />

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:col-span-4 lg:grid-cols-1">
          <StatTile
            tone={late > 0 ? 'danger' : 'success'}
            icon={
              late > 0 ? (
                <AlarmClock size={16} strokeWidth={ICON_STROKE} />
              ) : (
                <Check size={16} strokeWidth={ICON_STROKE} />
              )
            }
            value={String(late)}
            label={late > 0 ? 'en retard' : 'rien en retard'}
            href={urlFor('lists')}
          />
          <StatTile
            tone="menu"
            icon={<ShoppingBasket size={16} strokeWidth={ICON_STROKE} />}
            value={String(overview.shoppingCount)}
            label={
              overview.shoppingCount === 0
                ? 'rien à acheter'
                : overview.shoppingCount > 1
                  ? 'articles à acheter'
                  : 'article à acheter'
            }
            href={urlFor('lists')}
          />
          <StatTile
            tone="budget"
            icon={<Wallet size={16} strokeWidth={ICON_STROKE} />}
            value={budgetLeftCents === null ? '—' : formatAmount(budgetLeftCents)}
            label={budgetLeftCents === null ? 'définir un budget' : 'reste ce mois'}
            href={urlFor('money')}
          />
        </div>

        <Board
          overdue={overview.overdue}
          today={others}
          someday={overview.someday}
          className="lg:col-span-8"
        />

        <div className="flex flex-col gap-4 lg:col-span-4">
          {medications.length > 0 && <Medications medications={medications} />}
          <Tonight meals={meals} ideas={dinnerIdeas} />
          <Tomorrow items={overview.tomorrow} />
        </div>
      </div>
    </Page>
  )
}

Today.layout = [AppShell]
