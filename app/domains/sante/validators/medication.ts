import vine from '@vinejs/vine'

const isoDate = /^\d{4}-\d{2}-\d{2}$/

export const medicationValidator = vine.create({
  name: vine.string().trim().minLength(1).maxLength(120),
  /** An existing habit of the person, or none. */
  habitId: vine.number().withoutDecimals().positive().nullable().optional(),
  /** Creates the habit « Prendre <name> » and links it. */
  newHabit: vine.boolean().optional(),
  unitsPerDay: vine.number().withoutDecimals().min(1).max(50),
  stock: vine.number().withoutDecimals().min(0).max(100000),
  boxSize: vine.number().withoutDecimals().min(1).max(10000).nullable().optional(),
  alertDays: vine.number().withoutDecimals().min(0).max(90),
  renewalsLeft: vine.number().withoutDecimals().min(0).max(50).nullable().optional(),
  prescriptionUntil: vine.string().regex(isoDate).nullable().optional(),
  notes: vine.string().trim().maxLength(500).nullable().optional(),
})

export const prescriptionValidator = vine.create({
  renewalsLeft: vine.number().withoutDecimals().min(0).max(50).nullable().optional(),
  prescriptionUntil: vine.string().regex(isoDate).nullable().optional(),
})
