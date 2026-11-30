import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import CareService from '#domains/sante/services/care_service'
import { careExpenseValidator, careRefundValidator } from '#domains/sante/validators/care_expense'
import { CARE_PAYERS, type CarePayer } from '#shared/types/sante'

/**
 * « Soins » fiche (Santé): care paid by the household and its refunds
 * from the Sécu and the mutuelle.
 */
@inject()
export default class CareExpensesController {
  constructor(private care: CareService) {}

  async index({ inertia }: HttpContext) {
    const cares = await this.care.list()
    return inertia.render('fiches/soins/index', { cares, summary: this.care.summary(cares) })
  }

  async store({ request, response, session }: HttpContext) {
    const { record, ...input } = await request.validateUsing(careExpenseValidator)
    await this.care.create(input, record ?? true)
    session.flash('success', `« ${input.label} » ajouté`)
    return response.redirect().back()
  }

  async update({ request, response, params }: HttpContext) {
    /** `record` only matters on creation. */
    const input = await request.validateUsing(careExpenseValidator)
    await this.care.update(Number(params.id), input)
    return response.redirect().back()
  }

  async destroy({ response, params }: HttpContext) {
    await this.care.delete(Number(params.id))
    return response.redirect().back()
  }

  async receive({ request, response, params, session }: HttpContext) {
    const { payer, ...input } = await request.validateUsing(careRefundValidator)
    await this.care.receive(Number(params.id), payer, input)
    session.flash('success', 'Remboursement noté dans Argent')
    return response.redirect().back()
  }

  async unreceive({ response, params }: HttpContext) {
    const payer = String(params.payer) as CarePayer
    if (!CARE_PAYERS.includes(payer)) return response.notFound()
    await this.care.unreceive(Number(params.id), payer)
    return response.redirect().back()
  }
}
