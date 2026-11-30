import vine from '@vinejs/vine'
import { euros } from '#validators/rules'
import { CARE_PAYERS } from '#shared/types/sante'

const isoDate = /^\d{4}-\d{2}-\d{2}$/

/** Amounts typed in euros (« 60 », « 16,50 »); an empty refund is none. */
export const careExpenseValidator = vine.create({
  label: vine.string().trim().minLength(1).maxLength(120),
  occurredOn: vine.string().regex(isoDate),
  amount: euros(),
  patient: vine.string().trim().maxLength(80).nullable().optional(),
  secu: euros().nullable().optional(),
  mutuelle: euros().nullable().optional(),
  notes: vine.string().trim().maxLength(500).nullable().optional(),
  /** Records the expense in Budget (on creation). */
  record: vine.boolean().optional(),
})

export const careRefundValidator = vine.create({
  payer: vine.enum(CARE_PAYERS),
  /** The amount actually received, when it differs from the expected one. */
  amount: euros().nullable().optional(),
  receivedOn: vine.string().regex(isoDate).nullable().optional(),
})
