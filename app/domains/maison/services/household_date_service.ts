import { Exception } from '@adonisjs/core/exceptions'
import { DateTime } from 'luxon'
import HouseholdDate from '#domains/maison/models/household_date'
import { HOME_ZONE, today } from '#support/dates'
import { currentUserId } from '#support/actor'
import type { HouseholdDateKind, HouseholdDateRow } from '#shared/types/maison'

export type HouseholdDateInput = {
  label: string
  kind: HouseholdDateKind
  month: number
  day: number
  year?: number | null
  notes?: string | null
}

/**
 * The day of `month`/`day` in `year`: a 29 February falls on the 28th in
 * a common year.
 */
export function dayIn(year: number, month: number, day: number): DateTime {
  const first = DateTime.fromObject({ year, month, day: 1 }, { zone: HOME_ZONE })
  return first.set({ day: Math.min(day, first.daysInMonth ?? 28) })
}

/** The next time a yearly date comes, on or after `from`. */
export function nextOccurrence(month: number, day: number, from: DateTime): DateTime {
  const start = from.startOf('day')
  const thisYear = dayIn(start.year, month, day)
  return thisYear >= start ? thisYear : dayIn(start.year + 1, month, day)
}

/**
 * Public service of Maison for the household's dates (birthdays, wedding
 * anniversaries, celebrations): each comes back every year.
 */
export default class HouseholdDateService {
  /** Every date, the next to come first. */
  async list(from: DateTime = today()): Promise<HouseholdDateRow[]> {
    const dates = await HouseholdDate.query()
    return dates
      .map((date) => this.toRow(date, from))
      .sort((a, b) => a.daysUntil - b.daysUntil || a.label.localeCompare(b.label, 'fr'))
  }

  /**
   * The occurrences between two days (included), for the Agenda and the
   * reminders: a date may come twice over a long window.
   */
  async occurrences(
    start: DateTime,
    end: DateTime
  ): Promise<Array<{ date: HouseholdDateRow; on: string }>> {
    const dates = await HouseholdDate.query()
    const result: Array<{ date: HouseholdDateRow; on: string }> = []
    for (const date of dates) {
      for (let year = start.year; year <= end.year; year++) {
        const on = dayIn(year, date.month, date.day)
        if (on < start.startOf('day') || on > end) continue
        result.push({ date: this.toRow(date, on), on: on.toISODate()! })
      }
    }
    return result.sort((a, b) => a.on.localeCompare(b.on))
  }

  async create(input: HouseholdDateInput): Promise<HouseholdDate> {
    this.check(input)
    return HouseholdDate.create({ ...this.values(input), createdById: currentUserId() })
  }

  async update(id: number, input: HouseholdDateInput): Promise<HouseholdDate> {
    this.check(input)
    const date = await HouseholdDate.findOrFail(id)
    date.merge(this.values(input))
    await date.save()
    return date
  }

  async delete(id: number) {
    const date = await HouseholdDate.findOrFail(id)
    await date.delete()
  }

  /** A day that exists in that month (in a leap year: 29 February is fine). */
  private check(input: HouseholdDateInput) {
    const days = dayIn(2024, input.month, 1).daysInMonth ?? 31
    if (input.day > days) {
      throw new Exception('Ce jour n’existe pas dans ce mois', { status: 422 })
    }
    if (input.year && input.year > today().year) {
      throw new Exception('L’année est dans le futur', { status: 422 })
    }
  }

  private values(input: HouseholdDateInput) {
    return {
      label: input.label,
      kind: input.kind,
      month: input.month,
      day: input.day,
      year: input.year ?? null,
      notes: input.notes?.trim() || null,
    }
  }

  /** Its next time from `from` (included), the days until it, the years it marks. */
  private toRow(date: HouseholdDate, from: DateTime): HouseholdDateRow {
    const next = nextOccurrence(date.month, date.day, from)
    return {
      id: date.id,
      label: date.label,
      kind: date.kind,
      month: date.month,
      day: date.day,
      year: date.year,
      notes: date.notes,
      nextOn: next.toISODate()!,
      daysUntil: Math.round(next.diff(today(), 'days').days),
      years: date.year ? next.year - date.year : null,
    }
  }
}
