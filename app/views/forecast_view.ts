import { inject } from '@adonisjs/core'
import db from '@adonisjs/lucid/services/db'
import EnvelopeService from '#domains/budget/services/envelope_service'
import InvestmentCalendarService from '#domains/budget/services/investment_calendar_service'
import RecurringIncomeService from '#domains/budget/services/recurring_income_service'
import BillService from '#domains/maison/services/bill_service'
import SubscriptionService from '#domains/maison/services/subscription_service'
import { toIsoDate, today } from '#support/dates'
import type { ForecastEvent, MoneyForecast } from '#shared/types/budget'

/**
 * Read model of the end of month forecast, for the current accounts:
 *
 *   today's balance
 *   + the recurring incomes still to come (to a current account)
 *   − the subscription debits still to come
 *   − the unpaid bills due by the end of the month (late ones included)
 *   − the planned investments still to come
 *   − what the envelopes still allow, beyond the debits and bills above
 *     that belong to them (not counted twice).
 *
 * « To come » means from tomorrow: what is due today is already recorded
 * by the scheduler. Read only.
 */
@inject()
export default class ForecastView {
  constructor(
    private envelopes: EnvelopeService,
    private incomes: RecurringIncomeService,
    private subscriptions: SubscriptionService,
    private bills: BillService,
    private investments: InvestmentCalendarService
  ) {}

  async month(day = today()): Promise<MoneyForecast> {
    const tomorrow = day.plus({ days: 1 })
    const end = day.endOf('month').startOf('day')
    const endOn = toIsoDate(end)

    const [
      accounts,
      envelopes,
      incomes,
      debits,
      unpaid,
      plans,
      subscriptionEnvelopes,
      billEnvelopes,
    ] = await Promise.all([
      db
        .from('accounts')
        .select('accounts.id', 'accounts.type')
        .select(
          db.raw(
            '(accounts.opening_balance_cents + coalesce((select sum(t.amount_cents) from transactions t where t.account_id = accounts.id and t.occurred_on <= ?), 0))::bigint as balance',
            [toIsoDate(day)]
          )
        ),
      this.envelopes.list(),
      tomorrow <= end ? this.incomes.occurrences(tomorrow, end) : Promise.resolve([]),
      tomorrow <= end ? this.subscriptions.occurrences(tomorrow, end) : Promise.resolve([]),
      this.bills.unpaid(),
      tomorrow <= end
        ? this.investments.occurrences(toIsoDate(tomorrow), endOn)
        : Promise.resolve([]),
      db.from('subscriptions').select('id', 'envelope_id'),
      db.from('bills').whereNull('paid_on').select('id', 'envelope_id'),
    ])

    const current = new Set(
      accounts.filter((row) => row.type === 'checking').map((row) => Number(row.id))
    )
    const todayCents = accounts
      .filter((row) => current.has(Number(row.id)))
      .reduce((sum, row) => sum + Number(row.balance), 0)

    const envelopeOf = {
      subscription: new Map(subscriptionEnvelopes.map((row) => [row.id, row.envelope_id])),
      bill: new Map(billEnvelopes.map((row) => [row.id, row.envelope_id])),
    }
    /** Scheduled outflows already counted, per envelope. */
    const scheduled = new Map<number, number>()
    const reserve = (envelopeId: number | null | undefined, cents: number) => {
      if (envelopeId) scheduled.set(envelopeId, (scheduled.get(envelopeId) ?? 0) + cents)
    }

    const upcoming: ForecastEvent[] = []
    for (const { income, date } of incomes) {
      if (income.accountId !== null && !current.has(income.accountId)) continue
      upcoming.push({ date, label: income.label, cents: income.amountCents, kind: 'income' })
    }
    for (const { subscription, date } of debits) {
      upcoming.push({
        date: toIsoDate(date),
        label: subscription.name,
        cents: -subscription.priceCents,
        kind: 'subscription',
      })
      reserve(envelopeOf.subscription.get(subscription.id), subscription.priceCents)
    }
    for (const bill of unpaid) {
      if (bill.dueOn > endOn) continue
      upcoming.push({
        date: bill.dueOn,
        label: `Facture ${bill.provider}`,
        cents: -bill.amountCents,
        kind: 'bill',
      })
      reserve(envelopeOf.bill.get(bill.id), bill.amountCents)
    }
    for (const { plan, date } of plans) {
      upcoming.push({
        date,
        label: `Versement ${plan.accountName}`,
        cents: -plan.amountCents,
        kind: 'plan',
      })
    }
    upcoming.sort((a, b) => a.date.localeCompare(b.date) || b.cents - a.cents)

    const sum = (kind: ForecastEvent['kind']) =>
      upcoming.filter((event) => event.kind === kind).reduce((total, e) => total + e.cents, 0)
    const envelopesCents = envelopes.reduce(
      (total, envelope) =>
        total +
        Math.max(
          0,
          // A smoothed envelope may hold several months: expect one of them.
          Math.min(envelope.monthlyBudgetCents, envelope.allowanceCents - envelope.spentCents) -
            (scheduled.get(envelope.id) ?? 0)
        ),
      0
    )
    const incomeCents = sum('income')
    const debitsCents = -sum('subscription')
    const billsCents = -sum('bill')
    const plansCents = -sum('plan')

    return {
      endOn,
      hasCurrentAccount: current.size > 0,
      todayCents,
      incomeCents,
      debitsCents,
      billsCents,
      plansCents,
      envelopesCents,
      endCents: todayCents + incomeCents - debitsCents - billsCents - plansCents - envelopesCents,
      upcoming,
    }
  }
}
