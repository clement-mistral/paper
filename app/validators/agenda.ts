import vine from '@vinejs/vine'

/**
 * The Agenda's window, from its URL: `?du=2026-12-14` (14 days from that
 * day) or `?vue=mois&mois=2026-12` (a month). Anything else falls back to
 * today.
 */
export const agendaValidator = vine.create({
  du: vine
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  vue: vine.enum(['jours', 'mois']).optional(),
  mois: vine
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .optional(),
})
