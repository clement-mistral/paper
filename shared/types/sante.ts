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

/** Who pays back a care expense. */
export const CARE_PAYERS = ['secu', 'mutuelle'] as const
export type CarePayer = (typeof CARE_PAYERS)[number]

export const carePayerLabels: Record<CarePayer, string> = {
  secu: 'Sécu',
  mutuelle: 'Mutuelle',
}

export type CareRefund = {
  /** Expected, then received (corrected when it differs). */
  cents: number
  /** `YYYY-MM-DD` once received. */
  receivedOn: string | null
}

export type CareExpenseRow = {
  id: number
  label: string
  occurredOn: string
  amountCents: number
  patient: string | null
  secu: CareRefund | null
  mutuelle: CareRefund | null
  notes: string | null
  /** What stays for the household once everything is paid back. */
  leftCents: number
  /** Expected and not received yet. */
  waitingCents: number
  /** Days since the care, while something is still awaited. */
  waitingDays: number | null
  /** The expense is in Budget. */
  recorded: boolean
}

export type CareSummary = {
  waitingCents: number
  /** Paid, then paid back, over the last twelve months. */
  yearPaidCents: number
  yearRefundedCents: number
}
