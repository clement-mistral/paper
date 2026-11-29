import vine from '@vinejs/vine'
import { ATTACHABLE_TYPES, DOCUMENT_KINDS } from '#shared/types/documents'

export const documentValidator = vine.create({
  attachableType: vine.enum(ATTACHABLE_TYPES),
  attachableId: vine.number().withoutDecimals().positive(),
  url: vine
    .string()
    .trim()
    .url({ protocols: ['http', 'https'], require_protocol: true })
    .maxLength(2000),
  title: vine.string().trim().maxLength(200).nullable().optional(),
  kind: vine.enum(DOCUMENT_KINDS),
})

export const documentUpdateValidator = vine.create({
  title: vine.string().trim().maxLength(200).nullable().optional(),
  kind: vine.enum(DOCUMENT_KINDS),
})
