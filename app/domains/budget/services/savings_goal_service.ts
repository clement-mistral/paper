import { Exception } from '@adonisjs/core/exceptions'
import { type DateTime } from 'luxon'
import SavingsGoal from '#domains/budget/models/savings_goal'
import SavingsGoalEntry from '#domains/budget/models/savings_goal_entry'
import { currentUserId } from '#support/actor'
import { fromIsoDate, toIsoDate, today } from '#support/dates'
import type { SavingsGoalRow } from '#shared/types/budget'

export type SavingsGoalInput = {
  label: string
  targetCents: number
  /** `YYYY-MM`, or none. */
  targetMonth?: string | null
}

/**
 * Months from the month of `from` to `month` (`YYYY-MM`), both included:
 * from November to July, 9. Zero or less once the month is past.
 */
export function monthsUntil(month: string, from: DateTime): number {
  const [year, monthNumber] = month.split('-').map(Number)
  return (year - from.year) * 12 + (monthNumber - from.month) + 1
}

/**
 * Where a goal stands on `from`: saved, left, and the effort per month
 * to reach it by its month (rounded up to the euro, so that it is made).
 */
export function standing(
  targetCents: number,
  savedCents: number,
  targetMonth: string | null,
  from: DateTime
) {
  const leftCents = Math.max(0, targetCents - savedCents)
  const reached = leftCents === 0
  const monthsLeft = targetMonth ? monthsUntil(targetMonth, from) : null
  const late = !reached && monthsLeft !== null && monthsLeft <= 0
  const monthlyCents =
    reached || monthsLeft === null || monthsLeft <= 0
      ? null
      : Math.ceil(leftCents / monthsLeft / 100) * 100
  return { leftCents, reached, monthsLeft, late, monthlyCents }
}

/**
 * Public service of Budget for savings goals: a target, an optional
 * month, and what was set aside for it.
 */
export default class SavingsGoalService {
  async list(from: DateTime = today()): Promise<SavingsGoalRow[]> {
    const goals = await SavingsGoal.query()
      .preload('entries', (query) => query.orderBy('occurred_on', 'desc').orderBy('id', 'desc'))
      .orderBy('created_at')
    return goals
      .map((goal) => {
        const savedCents = goal.entries.reduce((total, entry) => total + entry.amountCents, 0)
        const targetMonth = goal.targetOn ? goal.targetOn.toFormat('yyyy-MM') : null
        return {
          id: goal.id,
          label: goal.label,
          targetCents: goal.targetCents,
          targetMonth,
          savedCents,
          ...standing(goal.targetCents, savedCents, targetMonth, from),
          entries: goal.entries.map((entry) => ({
            id: entry.id,
            amountCents: entry.amountCents,
            occurredOn: toIsoDate(entry.occurredOn),
          })),
        }
      })
      .sort((a, b) => Number(a.reached) - Number(b.reached))
  }

  async create(input: SavingsGoalInput): Promise<SavingsGoal> {
    return SavingsGoal.create(this.values(input))
  }

  async update(id: number, input: SavingsGoalInput): Promise<SavingsGoal> {
    const goal = await SavingsGoal.findOrFail(id)
    goal.merge(this.values(input))
    await goal.save()
    return goal
  }

  /** Its entries go with it. */
  async delete(id: number) {
    const goal = await SavingsGoal.findOrFail(id)
    await goal.delete()
  }

  /**
   * Money set aside for a goal (positive) or taken back (negative), never
   * below zero in all.
   */
  async addEntry(goalId: number, amountCents: number, occurredOn: string = toIsoDate(today())) {
    if (amountCents === 0) throw new Exception('Indiquez un montant', { status: 422 })
    const goal = await SavingsGoal.query().where('id', goalId).preload('entries').firstOrFail()
    const saved = goal.entries.reduce((total, entry) => total + entry.amountCents, 0)
    if (saved + amountCents < 0) {
      throw new Exception('On ne peut pas retirer plus que ce qui a été mis de côté', {
        status: 422,
      })
    }
    return SavingsGoalEntry.create({
      savingsGoalId: goalId,
      amountCents,
      occurredOn: fromIsoDate(occurredOn),
      createdById: currentUserId(),
    })
  }

  async deleteEntry(goalId: number, entryId: number) {
    await SavingsGoalEntry.query().where({ id: entryId, savingsGoalId: goalId }).delete()
  }

  private values(input: SavingsGoalInput) {
    return {
      label: input.label,
      targetCents: input.targetCents,
      targetOn: input.targetMonth ? fromIsoDate(`${input.targetMonth}-01`) : null,
    }
  }
}
