import vine from '@vinejs/vine'
import { HOUSEHOLD_DATE_KINDS } from '#shared/types/maison'

export const householdDateValidator = vine.create({
  label: vine.string().trim().minLength(1).maxLength(120),
  kind: vine.enum(HOUSEHOLD_DATE_KINDS),
  month: vine.number().withoutDecimals().min(1).max(12),
  day: vine.number().withoutDecimals().min(1).max(31),
  year: vine.number().withoutDecimals().min(1900).nullable().optional(),
  notes: vine.string().trim().maxLength(500).nullable().optional(),
})
