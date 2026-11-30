import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import HouseholdDateService from '#domains/maison/services/household_date_service'
import { householdDateValidator } from '#domains/maison/validators/household_date'

/**
 * « Dates » fiche: the household's birthdays, anniversaries and
 * celebrations.
 */
@inject()
export default class HouseholdDatesController {
  constructor(private dates: HouseholdDateService) {}

  async index({ inertia }: HttpContext) {
    return inertia.render('fiches/dates/index', { dates: await this.dates.list() })
  }

  async store({ request, response, session }: HttpContext) {
    const input = await request.validateUsing(householdDateValidator)
    await this.dates.create(input)
    session.flash('success', `« ${input.label} » ajoutée`)
    return response.redirect().back()
  }

  async update({ request, response, params }: HttpContext) {
    const input = await request.validateUsing(householdDateValidator)
    await this.dates.update(Number(params.id), input)
    return response.redirect().back()
  }

  async destroy({ response, params }: HttpContext) {
    await this.dates.delete(Number(params.id))
    return response.redirect().back()
  }
}
