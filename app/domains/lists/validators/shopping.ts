import { SHOPPING_AISLES } from '#shared/types/lists'
import vine from '@vinejs/vine'

export const shoppingItemValidator = vine.create({
  label: vine.string().trim().minLength(1).maxLength(120),
})

export const usualShoppingValidator = vine.create({
  labels: vine.array(vine.string().trim().minLength(1).maxLength(120)).minLength(1).maxLength(200),
})

export const prepareShoppingValidator = vine.create({
  ids: vine.array(vine.number().withoutDecimals().positive()).minLength(1).maxLength(200),
})

export const shoppingAisleValidator = vine.create({
  aisle: vine.enum(SHOPPING_AISLES),
})

export const shoppingAisleOrderValidator = vine.create({
  order: vine.array(vine.enum(SHOPPING_AISLES)).minLength(1).maxLength(SHOPPING_AISLES.length),
})

/** `checked` given: set that state (idempotent); missing: toggle. */
export const shoppingCheckValidator = vine.create({
  checked: vine.boolean().optional(),
})
