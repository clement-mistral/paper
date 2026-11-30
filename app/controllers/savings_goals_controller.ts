import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import SavingsGoalService from '#domains/budget/services/savings_goal_service'
import { savingsEntryValidator, savingsGoalValidator } from '#domains/budget/validators/money'
import { formatAmount } from '#support/format'

/**
 * Savings goals, managed from « Argent ».
 */
@inject()
export default class SavingsGoalsController {
  constructor(private goals: SavingsGoalService) {}

  async store({ request, response, session }: HttpContext) {
    const { target, ...input } = await request.validateUsing(savingsGoalValidator)
    await this.goals.create({ ...input, targetCents: target })
    session.flash('success', `Objectif « ${input.label} » créé`)
    return response.redirect().back()
  }

  async update({ request, response, params }: HttpContext) {
    const { target, ...input } = await request.validateUsing(savingsGoalValidator)
    await this.goals.update(Number(params.id), { ...input, targetCents: target })
    return response.redirect().back()
  }

  async destroy({ response, params, session }: HttpContext) {
    await this.goals.delete(Number(params.id))
    session.flash('success', 'Objectif retiré')
    return response.redirect().back()
  }

  async storeEntry({ request, response, params, session }: HttpContext) {
    const { amount, withdraw } = await request.validateUsing(savingsEntryValidator)
    const cents = withdraw ? -Math.abs(amount) : Math.abs(amount)
    await this.goals.addEntry(Number(params.id), cents)
    session.flash(
      'success',
      withdraw ? `${formatAmount(Math.abs(amount))} repris` : `${formatAmount(amount)} mis de côté`
    )
    return response.redirect().back()
  }

  async destroyEntry({ response, params }: HttpContext) {
    await this.goals.deleteEntry(Number(params.id), Number(params.entryId))
    return response.redirect().back()
  }
}
