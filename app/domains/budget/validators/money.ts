import vine from '@vinejs/vine'
import { euros } from '#validators/rules'

/**
 * « Argent » forms: amounts typed in euros, accounts from selects.
 */
const accountId = () => vine.number().withoutDecimals().exists({ table: 'accounts', column: 'id' })

export const incomeFormValidator = vine.create({
  label: vine.string().trim().minLength(1).maxLength(160),
  amount: euros(),
  occurredOn: vine.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  accountId: accountId().optional(),
  envelopeId: vine
    .number()
    .withoutDecimals()
    .exists({ table: 'envelopes', column: 'id' })
    .optional(),
})

/**
 * The filters of « Toutes les transactions », from its URL; a wrong one
 * is dropped (see `MoneyController.transactions`).
 */
export const transactionFiltersValidator = vine.create({
  q: vine.string().trim().maxLength(100).optional(),
  mois: vine
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
  enveloppe: vine
    .string()
    .regex(/^(\d+|aucune)$/)
    .optional(),
  compte: vine.number().withoutDecimals().positive().optional(),
  type: vine.enum(['depenses', 'entrees', 'virements']).optional(),
  page: vine.number().withoutDecimals().min(1).max(10_000).optional(),
})

/**
 * A transaction corrected from « Argent » or the review; what its origin
 * allows is checked by TransactionService.update.
 */
export const transactionUpdateValidator = vine.create({
  label: vine.string().trim().minLength(1).maxLength(160),
  amount: euros(),
  occurredOn: vine.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  envelopeId: vine
    .number()
    .withoutDecimals()
    .exists({ table: 'envelopes', column: 'id' })
    .nullable(),
  accountId: accountId().nullable(),
})

/** A savings goal: what for, how much, by which month (or none). */
export const savingsGoalValidator = vine.create({
  label: vine.string().trim().minLength(1).maxLength(120),
  target: euros(),
  targetMonth: vine
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .nullable()
    .optional(),
})

/** Money set aside for a goal, or taken back (`withdraw`). */
export const savingsEntryValidator = vine.create({
  amount: euros(),
  withdraw: vine.boolean().optional(),
})

/** A recurring income: an amount on a day of each month. */
export const recurringIncomeValidator = vine.create({
  label: vine.string().trim().minLength(1).maxLength(120),
  amount: euros(),
  dayOfMonth: vine.number().withoutDecimals().min(1).max(31),
  accountId: accountId().optional(),
  firstOn: vine
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  isActive: vine.boolean().optional(),
})

export const transferFormValidator = vine.create({
  fromAccountId: accountId(),
  /** Must differ from the source: checked by `TransactionService.transfer`. */
  toAccountId: accountId(),
  amount: euros(),
  occurredOn: vine.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  label: vine.string().trim().maxLength(160).optional(),
})
