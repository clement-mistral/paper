import { inject } from '@adonisjs/core'
import logger from '@adonisjs/core/services/logger'
import db from '@adonisjs/lucid/services/db'
import { type DateTime } from 'luxon'
import RecurringIncome from '#domains/budget/models/recurring_income'
import TransactionService from '#domains/budget/services/transaction_service'
import { fromIsoDate, toIsoDate, today } from '#support/dates'
import type { RecurringIncomeRow } from '#shared/types/budget'

/** Transactions recorded for a recurring income carry this source. */
export const RECURRING_INCOME_SOURCE = 'recurring_income'

export type RecurringIncomeInput = {
  label: string
  amountCents: number
  dayOfMonth: number
  accountId: number | null
  /** The first day it is due; by default its next day after today. */
  firstOn?: string | null
  isActive?: boolean
}

/**
 * The `day` of the month of `month` (a day in it), clamped to the end of
 * short months: a « 31 » falls on 30/04.
 */
function dayOf(month: DateTime, day: number): DateTime {
  const start = month.startOf('month')
  return start.set({ day: Math.min(day, start.daysInMonth ?? 28) })
}

/** The first day `day` of a month on or after `from`. */
export function nextIncomeDate(day: number, from: DateTime): DateTime {
  const start = from.startOf('day')
  const candidate = dayOf(start, day)
  return candidate >= start ? candidate : dayOf(start.plus({ months: 1 }), day)
}

/**
 * Public service of Budget for recurring incomes: a salary typed once,
 * recorded each month on its day (`recordDue`, run by the scheduler),
 * and announced before that (Agenda, end of month forecast).
 */
@inject()
export default class RecurringIncomeService {
  constructor(private transactions: TransactionService) {}

  async list(): Promise<RecurringIncomeRow[]> {
    const rows = await RecurringIncome.query().preload('account').orderBy('day_of_month')
    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      amountCents: row.amountCents,
      dayOfMonth: row.dayOfMonth,
      accountId: row.accountId,
      accountName: row.account?.name ?? null,
      nextOn: toIsoDate(row.nextOn),
      isActive: row.isActive,
    }))
  }

  async create(input: RecurringIncomeInput): Promise<RecurringIncome> {
    const income = new RecurringIncome()
    this.fill(income, input)
    income.nextOn = input.firstOn
      ? fromIsoDate(input.firstOn)
      : nextIncomeDate(input.dayOfMonth, today().plus({ days: 1 }))
    await income.save()
    return income
  }

  /**
   * Changing the day moves the next date to that day, from the next date
   * already planned (a month already recorded is not recorded again).
   */
  async update(id: number, input: RecurringIncomeInput): Promise<RecurringIncome> {
    const income = await RecurringIncome.findOrFail(id)
    const dayChanged = income.dayOfMonth !== input.dayOfMonth
    this.fill(income, input)
    if (input.firstOn) income.nextOn = fromIsoDate(input.firstOn)
    else if (dayChanged) {
      const from =
        income.nextOn.startOf('month') > today()
          ? income.nextOn.startOf('month')
          : today().plus({ days: 1 })
      income.nextOn = nextIncomeDate(input.dayOfMonth, from)
    }
    await income.save()
    return income
  }

  /** The incomes already recorded stay in Argent. */
  async delete(id: number) {
    const income = await RecurringIncome.findOrFail(id)
    await income.delete()
  }

  /**
   * The days each active income is due between two days (included).
   */
  async occurrences(
    start: DateTime,
    end: DateTime
  ): Promise<Array<{ income: RecurringIncomeRow; date: string }>> {
    const all = await this.list()
    const incomes = all.filter((income) => income.isActive)
    const result: Array<{ income: RecurringIncomeRow; date: string }> = []
    for (const income of incomes) {
      let date = fromIsoDate(income.nextOn)
      while (date <= end) {
        if (date >= start) result.push({ income, date: toIsoDate(date) })
        date = nextIncomeDate(income.dayOfMonth, date.plus({ days: 1 }))
      }
    }
    return result.sort((a, b) => a.date.localeCompare(b.date))
  }

  /**
   * Records every income due on or before `reference` and moves its next
   * day forward. Idempotent, and catches up the days the server missed.
   */
  async recordDue(reference: DateTime = today()): Promise<number> {
    const due = await RecurringIncome.query()
      .where('is_active', true)
      .where('next_on', '<=', toIsoDate(reference))

    let recorded = 0
    for (const { id } of due) {
      recorded += await db.transaction(async (trx) => {
        const income = await RecurringIncome.query({ client: trx })
          .where('id', id)
          .forUpdate()
          .firstOrFail()
        let count = 0
        while (income.nextOn <= reference) {
          const occurredOn = toIsoDate(income.nextOn)
          const exists = await this.transactions.existsForSource(
            RECURRING_INCOME_SOURCE,
            income.id,
            occurredOn,
            trx
          )
          if (!exists) {
            await this.transactions.recordIncome(
              {
                amountCents: income.amountCents,
                label: income.label,
                occurredOn,
                accountId: income.accountId,
              },
              trx,
              { sourceType: RECURRING_INCOME_SOURCE, sourceId: income.id }
            )
            count++
          }
          income.nextOn = nextIncomeDate(income.dayOfMonth, income.nextOn.plus({ days: 1 }))
        }
        await income.save()
        return count
      })
    }

    if (recorded > 0) logger.info({ recorded }, 'recurring incomes recorded')
    return recorded
  }

  private fill(income: RecurringIncome, input: RecurringIncomeInput) {
    income.merge({
      label: input.label,
      amountCents: input.amountCents,
      dayOfMonth: input.dayOfMonth,
      accountId: input.accountId,
      isActive: input.isActive ?? true,
    })
  }
}
