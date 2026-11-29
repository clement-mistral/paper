import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import RecurringIncomeService from '#domains/budget/services/recurring_income_service'
import { recurringIncomeValidator } from '#domains/budget/validators/money'
import { formatAmount } from '#support/format'

/**
 * Recurring incomes, managed from « Argent ».
 */
@inject()
export default class RecurringIncomesController {
  constructor(private incomes: RecurringIncomeService) {}

  async store({ request, response, session }: HttpContext) {
    const { amount, accountId, ...input } = await request.validateUsing(recurringIncomeValidator)
    await this.incomes.create({ ...input, amountCents: amount, accountId: accountId ?? null })
    session.flash('success', `${input.label} : ${formatAmount(amount)} chaque mois`)
    return response.redirect().back()
  }

  async update({ request, response, params }: HttpContext) {
    const { amount, accountId, ...input } = await request.validateUsing(recurringIncomeValidator)
    await this.incomes.update(Number(params.id), {
      ...input,
      amountCents: amount,
      accountId: accountId ?? null,
    })
    return response.redirect().back()
  }

  async destroy({ response, params, session }: HttpContext) {
    await this.incomes.delete(Number(params.id))
    session.flash('success', 'Revenu régulier retiré ; ceux déjà reçus restent dans Argent')
    return response.redirect().back()
  }
}
