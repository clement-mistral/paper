import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { Exception } from '@adonisjs/core/exceptions'
import Medication from '#domains/sante/models/medication'
import { fromIsoDate, toIsoDate, today } from '#support/dates'
import type {
  HabitMedication,
  MedicationNext,
  MedicationRow,
  MedicationStatus,
} from '#shared/types/sante'

export type MedicationInput = {
  name: string
  habitId?: number | null
  unitsPerDay: number
  stock: number
  boxSize?: number | null
  alertDays: number
  renewalsLeft?: number | null
  prescriptionUntil?: string | null
  notes?: string | null
}

type Standing = {
  daysLeft: number
  runOutOn: string
  status: MedicationStatus
  next: MedicationNext
  prescriptionEnding: boolean
}

/**
 * How long the stock lasts and what to do next, on `day`:
 * - the days left are the full days the stock still covers;
 * - a new prescription is needed first when it has no box left to give
 *   (`renewalsLeft` 0) or ends before the stock runs out;
 * - `soon` when the stock or the prescription ends within the alert
 *   days, `out` when nothing is left for today.
 */
export function standing(
  medication: Pick<
    Medication,
    'stock' | 'unitsPerDay' | 'alertDays' | 'renewalsLeft' | 'prescriptionUntil'
  >,
  day: DateTime = today()
): Standing {
  const start = day.startOf('day')
  const daysLeft = Math.floor(medication.stock / Math.max(1, medication.unitsPerDay))
  const runOut = start.plus({ days: daysLeft })
  const until = medication.prescriptionUntil?.startOf('day') ?? null
  const prescriptionEnding =
    until !== null && until < start.plus({ days: medication.alertDays + 1 })
  const next: MedicationNext =
    medication.renewalsLeft === 0 || (until !== null && until < runOut) ? 'doctor' : 'pharmacy'
  const status: MedicationStatus =
    daysLeft === 0 ? 'out' : daysLeft <= medication.alertDays || prescriptionEnding ? 'soon' : 'ok'
  return { daysLeft, runOutOn: toIsoDate(runOut), status, next, prescriptionEnding }
}

/**
 * Public service of Santé for a person's medications. Each is private to
 * its person. Linked to a habit, its stock follows the checks: checking
 * the habit takes the day's units, unchecking gives them back.
 */
export default class MedicationService {
  /**
   * The person's medications, the most urgent first. `habits` names the
   * linked habits (they belong to Routine).
   */
  async list(
    userId: number,
    habits: Array<{ id: number; name: string }> = [],
    day: DateTime = today()
  ): Promise<MedicationRow[]> {
    const medications = await Medication.query().where('user_id', userId)
    const names = new Map(habits.map((habit) => [habit.id, habit.name]))
    return medications
      .map((medication) => this.toRow(medication, names, day))
      .sort((a, b) => a.daysLeft - b.daysLeft || a.name.localeCompare(b.name, 'fr'))
  }

  /** Those that need doing something about (stock low, prescription ending). */
  async attention(userId: number, day: DateTime = today()): Promise<MedicationRow[]> {
    const rows = await this.list(userId, [], day)
    return rows.filter((row) => row.status !== 'ok')
  }

  /** Per habit, the medication it takes (for the habit pills). */
  async byHabit(userId: number, day: DateTime = today()): Promise<Map<number, HabitMedication>> {
    const medications = await Medication.query()
      .where('user_id', userId)
      .whereNotNull('habit_id')
      .orderBy('id')
    const result = new Map<number, HabitMedication>()
    for (const medication of medications) {
      if (result.has(medication.habitId!)) continue
      const { daysLeft, status } = standing(medication, day)
      result.set(medication.habitId!, {
        id: medication.id,
        name: medication.name,
        daysLeft,
        status,
      })
    }
    return result
  }

  async create(userId: number, input: MedicationInput): Promise<Medication> {
    return Medication.create({ userId, ...this.values(input) })
  }

  async update(userId: number, id: number, input: MedicationInput): Promise<Medication> {
    const medication = await this.find(userId, id)
    medication.merge(this.values(input))
    await medication.save()
    return medication
  }

  async delete(userId: number, id: number) {
    const medication = await this.find(userId, id)
    await medication.delete()
  }

  /**
   * A box bought at the pharmacy: its units join the stock, and the
   * prescription has one renewal less (when followed).
   */
  async restock(userId: number, id: number): Promise<Medication> {
    const medication = await this.find(userId, id)
    if (!medication.boxSize) {
      throw new Exception('Indiquez d’abord combien contient une boîte', { status: 422 })
    }
    if (medication.renewalsLeft === 0) {
      throw new Exception('L’ordonnance ne donne plus de boîte : notez la nouvelle d’abord', {
        status: 422,
      })
    }
    medication.stock += medication.boxSize
    if (medication.renewalsLeft !== null) medication.renewalsLeft -= 1
    await medication.save()
    return medication
  }

  /** A new prescription from the doctor: its renewals and its end. */
  async renewPrescription(
    userId: number,
    id: number,
    input: { renewalsLeft?: number | null; prescriptionUntil?: string | null }
  ): Promise<Medication> {
    const medication = await this.find(userId, id)
    medication.renewalsLeft = input.renewalsLeft ?? null
    medication.prescriptionUntil = input.prescriptionUntil
      ? fromIsoDate(input.prescriptionUntil)
      : null
    await medication.save()
    return medication
  }

  /**
   * The habit was checked (or unchecked) for a day: the medications it
   * takes lose (or get back) a day of units. The stock never goes below
   * zero.
   */
  async habitToggled(habitId: number, checked: boolean, trx?: TransactionClientContract) {
    const query = (trx ?? db).from('medications').where('habit_id', habitId)
    await query.update({
      stock: checked
        ? db.raw('greatest(0, stock - units_per_day)')
        : db.raw('stock + units_per_day'),
      updated_at: DateTime.now().toJSDate(),
    })
  }

  private async find(userId: number, id: number): Promise<Medication> {
    return Medication.query().where({ id, userId }).firstOrFail()
  }

  private values(input: MedicationInput) {
    return {
      name: input.name,
      habitId: input.habitId ?? null,
      unitsPerDay: input.unitsPerDay,
      stock: input.stock,
      boxSize: input.boxSize ?? null,
      alertDays: input.alertDays,
      renewalsLeft: input.renewalsLeft ?? null,
      prescriptionUntil: input.prescriptionUntil ? fromIsoDate(input.prescriptionUntil) : null,
      notes: input.notes?.trim() || null,
    }
  }

  private toRow(medication: Medication, habits: Map<number, string>, day: DateTime): MedicationRow {
    return {
      id: medication.id,
      name: medication.name,
      habitId: medication.habitId,
      habitName: medication.habitId ? (habits.get(medication.habitId) ?? null) : null,
      unitsPerDay: medication.unitsPerDay,
      stock: medication.stock,
      boxSize: medication.boxSize,
      alertDays: medication.alertDays,
      renewalsLeft: medication.renewalsLeft,
      prescriptionUntil: medication.prescriptionUntil
        ? toIsoDate(medication.prescriptionUntil)
        : null,
      notes: medication.notes,
      ...standing(medication, day),
    }
  }
}
