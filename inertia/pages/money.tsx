import { useState } from 'react'
import { router } from '@inertiajs/react'
import { Form, Link } from '@adonisjs/inertia/react'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  FileText,
  Banknote,
  CalendarClock,
  Gauge,
  Landmark,
  Minus,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react'
import AppShell from '~/layouts/app_shell'
import Button, { buttonClasses } from '~/components/ui/button'
import Input from '~/components/ui/input'
import Select from '~/components/ui/select'
import { ICON_STROKE } from '~/lib/icons'
import ColumnChart from '~/components/charts/column_chart'
import LineChart from '~/components/charts/line_chart'
import { AllocationBar } from '~/components/domain/portfolio_parts'
import TransactionTable from '~/components/domain/transaction_table'
import SavingsGoalsSection from '~/components/domain/savings_goals_section'
import Page, { HeroLights } from '~/components/ui/page'
import Section from '~/components/ui/section'
import { urlFor } from '~/client'
import { cn } from '~/lib/cn'
import { useOpenCapture } from '~/lib/capture'
import {
  formatAmount,
  formatAxisAmount,
  formatDayMonth,
  formatMonthLong,
  formatMonthShort,
} from '~/lib/format'
import {
  budgetWindowLabel,
  type EnvelopeSummary,
  type MoneyForecast,
  type MoneyOverview,
  type MoneyTab,
  type NetWorthHistory,
  type RecurringIncomeRow,
  type SavingsGoalRow,
} from '#shared/types/budget'
import type { InertiaProps } from '~/types'

/** Literal classes, for Tailwind: one hue per kind of wealth. */
const NET_WORTH_COLORS: Record<string, string> = {
  current: 'bg-accent',
  savings: 'bg-budget',
  investments: 'bg-budget-ink',
  vehicles: 'bg-auto',
}

const signed = (cents: number) => `${cents >= 0 ? '+' : '−'}${formatAmount(Math.abs(cents))}`

/** Before this day of the month, the pace says too little to project. */
const PROJECTION_FROM_DAY = 5

/**
 * The month at a glance: what is left to spend, whether the spending runs
 * ahead of the month, and the money in and out.
 */
function MonthHero({ overview, className }: { overview: MoneyOverview; className?: string }) {
  const now = new Date()
  const day = now.getDate()
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const daysLeft = daysInMonth - day
  const monthRatio = day / daysInMonth
  const budget = overview.budgetedThisMonthCents
  const spent = overview.spentThisMonthCents
  const left = budget - spent
  const spentRatio = budget > 0 ? spent / budget : 0
  const projected = Math.round((spent / day) * daysInMonth)
  const month = formatMonthLong(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  ).toLowerCase()
  const pace =
    budget === 0
      ? null
      : spentRatio > 1
        ? { label: 'Budget dépassé', tone: 'bg-[#ffd2cd] text-[#7a1d17]' }
        : spentRatio > monthRatio + 0.08
          ? { label: 'Plus vite que prévu', tone: 'bg-[#ffe1a6] text-[#5c3a00]' }
          : { label: 'Dans les clous', tone: 'bg-white text-[#04573d]' }

  return (
    <section
      aria-label="Ce mois-ci"
      className={cn(
        'page-hero hero-budget flex min-w-0 flex-col gap-5 rounded-hero p-5 sm:p-7',
        className
      )}
    >
      <HeroLights />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-white/85 uppercase">
            {month} · encore {daysLeft} jour{daysLeft > 1 ? 's' : ''}
          </p>
          <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
            {budget > 0
              ? left >= 0
                ? `${formatAmount(left)} à dépenser`
                : `${formatAmount(-left)} de trop`
              : `${formatAmount(spent)} dépensés`}
          </p>
          <p className="mt-1 text-sm text-white/90">
            {budget > 0
              ? `${formatAmount(spent)} dépensés sur ${formatAmount(budget)} prévus`
              : 'Donnez un budget à vos enveloppes pour suivre ce qu’il reste.'}
          </p>
        </div>
        {pace && (
          <span
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-label font-semibold shadow-md',
              pace.tone
            )}
          >
            <Gauge size={14} strokeWidth={2} aria-hidden="true" />
            {pace.label}
          </span>
        )}
      </div>

      {budget > 0 && (
        <div
          className="relative h-2.5 rounded-full bg-white/20"
          role="img"
          aria-label={`${Math.round(spentRatio * 100)} % du budget dépensé, ${Math.round(monthRatio * 100)} % du mois écoulé`}
          title="Le trait marque aujourd’hui : la barre devrait rester derrière."
        >
          <div
            className="h-full rounded-full bg-white"
            style={{ width: `${Math.min(100, spentRatio * 100)}%` }}
          />
          <span
            aria-hidden="true"
            className="absolute -top-1.5 h-5.5 w-0.5 rounded-full bg-[#a5f3fc] shadow"
            style={{ left: `${monthRatio * 100}%` }}
          />
        </div>
      )}

      <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <div className="flex items-center gap-1.5">
          <ArrowDownLeft size={14} strokeWidth={2} aria-hidden="true" className="text-white/85" />
          <dt className="text-white/85">Entré</dt>
          <dd className="font-bold tabular-nums">{formatAmount(overview.incomeThisMonthCents)}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" className="text-white/85" />
          <dt className="text-white/85">Sorti</dt>
          <dd className="font-bold tabular-nums">{formatAmount(spent)}</dd>
        </div>
        {day >= PROJECTION_FROM_DAY && (
          <div className="flex items-center gap-1.5">
            <dt className="text-white/85">À ce rythme, fin du mois</dt>
            <dd className="font-bold tabular-nums">{formatAmount(projected)}</dd>
          </div>
        )}
      </dl>
    </section>
  )
}

/**
 * Net worth: its total, its change since the end of last month and its
 * share by kind.
 */
function NetWorthTile({ netWorth, className }: { netWorth: NetWorthHistory; className?: string }) {
  const change = netWorth.monthChangeCents
  return (
    <Link
      route="portfolios.index"
      className={cn(
        'group flex flex-col gap-3 rounded-panel bg-linear-to-br from-budget-soft to-surface/70 p-5 shadow-card ring-1 ring-budget/20 backdrop-blur-xl transition-[box-shadow,transform] duration-200 ease-paper hover:-translate-y-0.5 hover:shadow-xl hover:shadow-budget/20',
        className
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="flex flex-col">
          <span className="text-label text-budget-ink">Patrimoine</span>
          <span className="text-3xl font-bold tracking-tight text-ink tabular-nums">
            {formatAmount(netWorth.totalCents)}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-control bg-budget text-white shadow-lg shadow-budget/40 dark:text-bg"
        >
          <Landmark size={18} strokeWidth={ICON_STROKE} />
        </span>
      </span>
      {change !== null && (
        <span
          className={cn(
            'w-fit rounded-full px-2.5 py-0.5 text-label font-semibold',
            change >= 0 ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
          )}
        >
          {signed(change)} depuis la fin du mois dernier
        </span>
      )}
      <AllocationBar narrow slices={netWorth.parts} colorOf={(key) => NET_WORTH_COLORS[key]} />
      <span className="mt-auto inline-flex items-center gap-1 text-label text-budget-ink">
        Placements
        <ArrowRight
          size={14}
          strokeWidth={ICON_STROKE}
          aria-hidden="true"
          className="transition-transform group-hover:translate-x-0.5"
        />
      </span>
    </Link>
  )
}

/**
 * Where the current accounts should stand at the end of the month, and
 * what leads there.
 */
function ForecastTile({ forecast, className }: { forecast: MoneyForecast; className?: string }) {
  const negative = forecast.endCents < 0
  const month = formatMonthLong(forecast.endOn.slice(0, 7)).toLowerCase()
  const lines: Array<[string, number]> = [
    ['Revenus à venir', forecast.incomeCents],
    ['Prélèvements', -forecast.debitsCents],
    ['Factures à payer', -forecast.billsCents],
    ['Versements programmés', -forecast.plansCents],
    ['Reste des enveloppes', -forecast.envelopesCents],
  ]
  return (
    <section
      aria-labelledby="forecast-title"
      className={cn(
        'flex flex-col gap-3 rounded-panel bg-linear-to-br to-surface/70 p-5 shadow-card ring-1 backdrop-blur-xl',
        negative ? 'from-danger-soft ring-danger/30' : 'from-auto-soft ring-auto/20',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            id="forecast-title"
            className={cn('text-label', negative ? 'text-danger' : 'text-auto-ink')}
          >
            Fin {month} prévue
          </h2>
          <p
            className={cn(
              'text-3xl font-bold tracking-tight tabular-nums',
              negative ? 'text-danger' : 'text-ink'
            )}
          >
            {forecast.hasCurrentAccount ? signed(forecast.endCents) : '—'}
          </p>
          <p className="text-label text-muted">
            {forecast.hasCurrentAccount
              ? negative
                ? 'Découvert à prévoir sur vos comptes courants'
                : 'sur vos comptes courants'
              : 'Aucun compte courant à prévoir'}
          </p>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-control text-white shadow-lg dark:text-bg',
            negative ? 'bg-danger shadow-danger/40' : 'bg-auto shadow-auto/40'
          )}
        >
          <CalendarClock size={18} strokeWidth={ICON_STROKE} />
        </span>
      </div>

      {forecast.hasCurrentAccount ? (
        <>
          <dl className="flex flex-col gap-1 text-label">
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Aujourd’hui</dt>
              <dd className="font-medium text-ink tabular-nums">{signed(forecast.todayCents)}</dd>
            </div>
            {lines
              .filter(([, cents]) => cents !== 0)
              .map(([label, cents]) => (
                <div key={label} className="flex justify-between gap-2">
                  <dt className="text-muted">{label}</dt>
                  <dd
                    className={cn(
                      'font-medium tabular-nums',
                      cents > 0 ? 'text-success' : 'text-ink'
                    )}
                  >
                    {signed(cents)}
                  </dd>
                </div>
              ))}
          </dl>
          {forecast.upcoming.length > 0 && (
            <div className="border-t border-border/70 pt-3">
              <p className="mb-1.5 text-label text-muted">Prochains mouvements</p>
              <ul className="flex flex-col gap-1">
                {forecast.upcoming.slice(0, 4).map((event) => (
                  <li
                    key={`${event.kind}:${event.date}:${event.label}`}
                    className="flex items-center gap-2 text-label"
                  >
                    <span className="w-14 shrink-0 text-muted tabular-nums">
                      {formatDayMonth(event.date)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-ink">{event.label}</span>
                    <span
                      className={cn(
                        'shrink-0 font-medium tabular-nums',
                        event.cents > 0 ? 'text-success' : 'text-ink'
                      )}
                    >
                      {signed(event.cents)}
                    </span>
                  </li>
                ))}
                {forecast.upcoming.length > 4 && (
                  <li className="text-label text-muted">
                    et {forecast.upcoming.length - 4} autre
                    {forecast.upcoming.length - 4 > 1 ? 's' : ''}
                  </li>
                )}
              </ul>
            </div>
          )}
        </>
      ) : (
        <Link route="accounts.create" className="text-label font-medium text-auto-ink underline">
          Ajouter un compte courant
        </Link>
      )}
    </section>
  )
}

/**
 * The form of a recurring income: new, or editing one.
 */
function IncomeForm({
  income,
  accounts,
  defaultAccountId,
  onDone,
}: {
  income?: RecurringIncomeRow
  accounts: Array<{ id: number; name: string }>
  defaultAccountId: number | null
  onDone?: () => void
}) {
  return (
    <Form
      route={income ? 'recurring_incomes.update' : 'recurring_incomes.store'}
      routeParams={income ? { id: income.id } : undefined}
      options={{ preserveScroll: true }}
      resetOnSuccess={!income}
      onSuccess={onDone}
    >
      {({ errors, processing }) => (
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem_7rem_1fr_auto] sm:items-end">
          <Input
            label="Revenu"
            name="label"
            required
            placeholder="Salaire, allocations…"
            defaultValue={income?.label}
            error={errors.label}
          />
          <Input
            label="Montant"
            name="amount"
            inputMode="decimal"
            required
            placeholder="2 450"
            defaultValue={income ? String(income.amountCents / 100).replace('.', ',') : undefined}
            error={errors.amount}
          />
          <Input
            label="Le … du mois"
            name="dayOfMonth"
            type="number"
            min="1"
            max="31"
            required
            placeholder="28"
            defaultValue={income?.dayOfMonth}
            error={errors.dayOfMonth}
          />
          <Select
            label="Sur le compte"
            name="accountId"
            defaultValue={String(income?.accountId ?? defaultAccountId ?? accounts[0]?.id ?? '')}
            error={errors.accountId}
          >
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
          <div className="flex gap-1">
            <Button type="submit" variant={income ? 'primary' : 'secondary'} disabled={processing}>
              {income ? 'Enregistrer' : 'Ajouter'}
            </Button>
            {onDone && income && (
              <Button variant="ghost" onClick={onDone}>
                Annuler
              </Button>
            )}
          </div>
        </div>
      )}
    </Form>
  )
}

/**
 * Incomes typed once (salary…): recorded on their day each month, and
 * counted in the forecast before that.
 */
function RecurringIncomes({
  incomes,
  accounts,
  defaultAccountId,
  className,
}: {
  incomes: RecurringIncomeRow[]
  accounts: Array<{ id: number; name: string }>
  defaultAccountId: number | null
  className?: string
}) {
  const [editing, setEditing] = useState<number | null>(null)
  const monthly = incomes
    .filter((income) => income.isActive)
    .reduce((total, income) => total + income.amountCents, 0)
  return (
    <div id="revenus" className={cn('scroll-mt-6', className)}>
      <Section title="Revenus réguliers">
        <p className="-mt-1 text-label text-muted">
          {incomes.length === 0
            ? 'Votre salaire, une allocation, un loyer perçu : saisis une fois, ils s’enregistrent seuls chaque mois, à leur date, et comptent dans la prévision.'
            : `${formatAmount(monthly)} par mois, enregistrés seuls à leur date.`}
        </p>
        {incomes.length > 0 && (
          <ul className="flex flex-col gap-2">
            {incomes.map((income) =>
              editing === income.id ? (
                <li key={income.id} className="rounded-card bg-surface/85 p-3 ring-1 ring-border">
                  <IncomeForm
                    income={income}
                    accounts={accounts}
                    defaultAccountId={defaultAccountId}
                    onDone={() => setEditing(null)}
                  />
                </li>
              ) : (
                <li
                  key={income.id}
                  className="group flex items-center gap-3 rounded-card bg-surface/85 p-3 ring-1 ring-border/70"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-10 shrink-0 place-items-center rounded-control bg-budget text-white shadow-md shadow-budget/30 dark:text-bg"
                  >
                    <Banknote size={18} strokeWidth={ICON_STROKE} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold text-ink">{income.label}</span>
                    <span className="text-label text-muted">
                      le {income.dayOfMonth} du mois
                      {income.accountName && ` · ${income.accountName}`} · prochain le{' '}
                      {formatDayMonth(income.nextOn)}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-success tabular-nums">
                    +{formatAmount(income.amountCents)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Modifier ${income.label}`}
                    onClick={() => setEditing(income.id)}
                    className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  >
                    <Pencil size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Retirer ${income.label}`}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Ne plus enregistrer « ${income.label} » chaque mois ? Ceux déjà reçus restent.`
                        )
                      ) {
                        router.delete(urlFor('recurring_incomes.destroy', { id: income.id }), {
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
            )}
          </ul>
        )}
        {accounts.length === 0 ? (
          <Link
            route="accounts.create"
            className="text-label font-medium text-budget-ink underline"
          >
            Créez d’abord un compte
          </Link>
        ) : (
          <IncomeForm accounts={accounts} defaultAccountId={defaultAccountId} />
        )}
      </Section>
    </div>
  )
}

/** How far an envelope is into its budget. */
function envelopeState(envelope: EnvelopeSummary) {
  const ratio = envelope.allowanceCents > 0 ? envelope.spentCents / envelope.allowanceCents : 0
  return { ratio, state: ratio > 1 ? 'over' : ratio >= 0.85 ? 'close' : 'ok' }
}

/**
 * One envelope with a budget: what is left over its window, a gauge that
 * turns orange from 85 % and red past the budget.
 */
function EnvelopeCard({ envelope }: { envelope: EnvelopeSummary }) {
  const { spentCents, allowanceCents, budgetMonths } = envelope
  const { ratio, state } = envelopeState(envelope)
  return (
    <Link
      route="envelopes.show"
      routeParams={{ id: envelope.id }}
      className={cn(
        'flex h-full flex-col gap-2 rounded-card bg-surface/85 p-4 ring-1 transition-[box-shadow,transform] duration-200 ease-paper hover:-translate-y-0.5 hover:shadow-lift',
        state === 'over'
          ? 'ring-danger/40'
          : state === 'close'
            ? 'ring-warning-bar/50'
            : 'ring-border/70'
      )}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className="truncate text-sm font-semibold text-ink">{envelope.name}</span>
          {budgetMonths > 1 && (
            <span
              className="shrink-0 rounded-full bg-budget-soft px-1.5 text-[11px] font-medium text-budget-ink"
              title={`Budget lissé : ${formatAmount(envelope.monthlyBudgetCents)} par mois, compté sur les ${budgetMonths} derniers mois`}
            >
              {budgetMonths} mois
            </span>
          )}
        </span>
        <span className="shrink-0 text-label text-muted tabular-nums">
          {formatAmount(spentCents)} / {formatAmount(allowanceCents)}
        </span>
      </span>
      <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-callout">
        <span
          className={cn(
            'block h-full rounded-full',
            state === 'over' ? 'bg-danger' : state === 'close' ? 'bg-warning-bar' : 'bg-budget'
          )}
          style={{ width: `${Math.min(100, ratio * 100)}%` }}
        />
      </span>
      <span
        className={cn(
          'text-label font-medium',
          state === 'over' ? 'text-danger' : state === 'close' ? 'text-warning' : 'text-budget-ink'
        )}
      >
        {state === 'over'
          ? `${formatAmount(spentCents - allowanceCents)} de trop`
          : `reste ${formatAmount(allowanceCents - spentCents)}`}
        {budgetMonths > 1 && (
          <span className="font-normal text-muted"> {budgetWindowLabel(budgetMonths)}</span>
        )}
      </span>
    </Link>
  )
}

/**
 * The envelopes with a budget, the ones that need a look first; those
 * without one on a single line.
 */
function BudgetSection({
  envelopes,
  className,
}: {
  envelopes: EnvelopeSummary[]
  className?: string
}) {
  const budgeted = envelopes
    .filter((envelope) => envelope.monthlyBudgetCents > 0)
    .sort((a, b) => envelopeState(b).ratio - envelopeState(a).ratio)
  const free = envelopes.filter(
    (envelope) => envelope.monthlyBudgetCents === 0 && envelope.monthSpentCents !== 0
  )
  return (
    <Section
      title="Budget"
      action={{ label: 'Gérer les enveloppes', href: urlFor('envelopes.index') }}
      className={className}
    >
      {envelopes.length === 0 ? (
        <p className="text-sm text-muted">
          Les enveloppes répartissent votre budget : Courses, Carburant, Resto…{' '}
          <Link route="envelopes.create" className="font-medium text-budget-ink underline">
            Créer une enveloppe
          </Link>
        </p>
      ) : (
        <>
          {budgeted.length > 0 && (
            <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {budgeted.map((envelope) => (
                <li key={envelope.id}>
                  <EnvelopeCard envelope={envelope} />
                </li>
              ))}
            </ul>
          )}
          {free.length > 0 && (
            <p className="flex flex-wrap items-center gap-1.5 text-label text-muted">
              <span>Sans budget ce mois-ci :</span>
              {free.map((envelope) => (
                <Link
                  key={envelope.id}
                  route="envelopes.show"
                  routeParams={{ id: envelope.id }}
                  className="rounded-full bg-surface/85 px-2 py-0.5 text-ink ring-1 ring-border/70 hover:ring-budget/40"
                >
                  {envelope.name}{' '}
                  <span className="tabular-nums">{formatAmount(envelope.monthSpentCents)}</span>
                </Link>
              ))}
            </p>
          )}
          {budgeted.length > 0 && !budgeted.some((envelope) => envelope.budgetMonths > 1) && (
            <p className="text-label text-muted">
              Une dépense qui ne tombe pas chaque mois (pleins, factures) ? Lissez son enveloppe sur
              plusieurs mois depuis « Modifier ».
            </p>
          )}
        </>
      )}
    </Section>
  )
}

const VIEWS: Array<{ key: MoneyTab; label: string; icon: typeof Wallet }> = [
  { key: 'mois', label: 'Ce mois-ci', icon: Wallet },
  { key: 'epargne', label: 'Épargne', icon: PiggyBank },
  { key: 'revenus', label: 'Revenus', icon: Banknote },
]

/** The three views of « Argent », kept in the URL. */
function MoneyTabs({ view }: { view: MoneyTab }) {
  return (
    <nav aria-label="Vues d’Argent" className="glass w-fit p-1.5">
      <div className="flex gap-1 rounded-control bg-callout p-1">
        {VIEWS.map(({ key, label, icon: Icon }) => (
          <Link
            key={key}
            href={key === 'mois' ? urlFor('money') : `${urlFor('money')}?vue=${key}`}
            preserveScroll
            aria-current={view === key ? 'page' : undefined}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-label font-semibold transition-colors',
              view === key ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'
            )}
          >
            <Icon size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  )
}

/**
 * « Argent », in three views: the month (what is left, the forecast, the
 * budget, the latest transactions), savings (net worth and goals), and
 * the regular incomes.
 */
export default function Money({
  view,
  overview,
  netWorth,
  forecast,
  recurringIncomes,
  accounts,
  defaultAccountId,
  savingsGoals,
}: InertiaProps<{
  view: MoneyTab
  overview: MoneyOverview
  netWorth: NetWorthHistory
  forecast: MoneyForecast
  recurringIncomes: RecurringIncomeRow[]
  accounts: Array<{ id: number; name: string }>
  defaultAccountId: number | null
  savingsGoals: SavingsGoalRow[]
}>) {
  const openCapture = useOpenCapture()
  const hasHistory = netWorth.history.length >= 2
  const monthlyBudget = overview.envelopes.reduce(
    (total, envelope) => total + envelope.monthlyBudgetCents,
    0
  )

  return (
    <Page
      bare
      wide
      title="Argent"
      description="Chaque euro, d’où qu’il vienne."
      actions={
        <>
          <button
            type="button"
            onClick={() => openCapture('Une dépense : « courses 54,20 € », « resto 38 € hier »…')}
            className={buttonClasses('primary')}
          >
            <Minus size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Dépense
          </button>
          <Link route="money.income" className={buttonClasses('secondary')}>
            <Plus size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Entrée
          </Link>
          <Link route="money.transfer" className={buttonClasses('secondary')}>
            <ArrowLeftRight size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Virement
          </Link>
          <Link route="reports.current" className={buttonClasses('secondary')}>
            <FileText size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Compte rendu
          </Link>
        </>
      }
    >
      <MoneyTabs view={view} />

      {view === 'mois' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <MonthHero overview={overview} className="lg:col-span-8" />
          <ForecastTile forecast={forecast} className="lg:col-span-4" />

          <BudgetSection envelopes={overview.envelopes} className="lg:col-span-12" />

          <Section
            title="Dernières transactions"
            action={{ label: 'Tout voir et chercher', href: urlFor('money.transactions') }}
            className="min-w-0 lg:col-span-12"
          >
            <TransactionTable
              transactions={overview.transactions}
              allowDelete
              options={{
                accounts,
                envelopes: overview.envelopes.map(({ id, name }) => ({ id, name })),
              }}
            />
          </Section>

          <Section title="Dépenses par mois" className="min-w-0 lg:col-span-12">
            <ColumnChart
              title="Dépenses des 12 derniers mois"
              domain="budget"
              data={overview.monthlySpending.map(({ month, cents }) => ({
                key: month,
                label: formatMonthShort(month),
                detail: formatMonthLong(month),
                value: cents,
              }))}
              format={formatAmount}
              formatAxis={formatAxisAmount}
              reference={
                monthlyBudget > 0
                  ? {
                      value: monthlyBudget,
                      label: `Budget par mois : ${formatAmount(monthlyBudget)}`,
                    }
                  : undefined
              }
            />
          </Section>
        </div>
      )}

      {view === 'epargne' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <NetWorthTile
            netWorth={netWorth}
            className={hasHistory ? 'lg:col-span-4' : 'lg:col-span-12'}
          />
          {hasHistory && (
            <Section title="Patrimoine sur 12 mois" className="min-w-0 lg:col-span-8">
              <LineChart
                title="Patrimoine sur 12 mois"
                domain="budget"
                data={netWorth.history.map((point, index) => ({
                  key: point.date,
                  date: point.date,
                  value: point.cents,
                  detail:
                    index === netWorth.history.length - 1
                      ? 'Aujourd’hui'
                      : `Fin ${formatMonthLong(point.date.slice(0, 7)).toLowerCase()}`,
                }))}
                format={formatAmount}
                formatAxis={formatAxisAmount}
                formatTick={(date) => formatMonthShort(date.slice(0, 7))}
                tableHeader={['Fin de mois', 'Patrimoine']}
              />
            </Section>
          )}
          <SavingsGoalsSection goals={savingsGoals} className="lg:col-span-12" />
        </div>
      )}

      {view === 'revenus' && (
        <RecurringIncomes
          incomes={recurringIncomes}
          accounts={accounts}
          defaultAccountId={defaultAccountId}
        />
      )}
    </Page>
  )
}

Money.layout = [AppShell]
