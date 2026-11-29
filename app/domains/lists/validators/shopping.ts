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

/** `checked` given: set that state (idempotent); missing: toggle. */
export const shoppingCheckValidator = vine.create({
  checked: vine.boolean().optional(),
})
