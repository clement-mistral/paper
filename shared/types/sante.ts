/**
 * Santé: a person's medications, their stock and their prescription.
 */

/** `ok`; `soon`: time to act (stock or prescription); `out`: none left. */
export type MedicationStatus = 'ok' | 'soon' | 'out'

/** Where to go next: buy a box, or get a new prescription first. */
export type MedicationNext = 'pharmacy' | 'doctor'

export type MedicationRow = {
  id: number
  name: string
  habitId: number | null
  habitName: string | null
  unitsPerDay: number
  stock: number
  boxSize: number | null
  alertDays: number
  renewalsLeft: number | null
  /** `YYYY-MM-DD`. */
  prescriptionUntil: string | null
  notes: string | null
  /** Full days still covered by the stock. */
  daysLeft: number
  /** First day without enough (`YYYY-MM-DD`). */
  runOutOn: string
  status: MedicationStatus
  next: MedicationNext
  /** The prescription ends within the alert days (or has ended). */
  prescriptionEnding: boolean
}

/** What a habit pill shows about its medication. */
export type HabitMedication = {
  id: number
  name: string
  daysLeft: number
  status: MedicationStatus
}
