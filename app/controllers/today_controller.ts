import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import RoutineService from '#domains/routine/services/routine_service'
import MedicationService from '#domains/sante/services/medication_service'
import MealPlanService from '#domains/menu/services/meal_plan_service'
import SuggestionService from '#domains/menu/services/suggestion_service'
import AgendaView from '#views/agenda_view'
import MoneyView from '#views/money_view'
import { toIsoDate, today } from '#support/dates'

@inject()
export default class TodayController {
  constructor(
    private agenda: AgendaView,
    private meals: MealPlanService,
    private suggestions: SuggestionService,
    private money: MoneyView,
    private routine: RoutineService,
    private medications: MedicationService
  ) {}

  /**
   * « Idées pour ce soir » only when no dinner is planned today. The
   * person's habits are checked here during the day, as in the review;
   * their medications show when it is time to restock.
   */
  async index({ inertia, auth }: HttpContext) {
    const day = toIsoDate(today())
    const userId = auth.getUserOrFail().id
    const [overview, meals, money, habits, medications] = await Promise.all([
      this.agenda.today(),
      this.meals.between(day, day),
      this.money.overview(),
      this.routine.habitsOn(userId, day),
      this.medications.attention(userId),
    ])
    const dinnerPlanned = meals.some((meal) => meal.slot === 'dinner')
    const dinnerIdeas = dinnerPlanned ? [] : await this.suggestions.suggest(3)
    /** The month's budget at a glance, when there is one. */
    const budgetLeftCents =
      money.budgetedThisMonthCents > 0
        ? money.budgetedThisMonthCents - money.spentThisMonthCents
        : null
    return inertia.render('today', {
      overview,
      dinnerIdeas,
      budgetLeftCents,
      habits,
      medications,
    })
  }
}
