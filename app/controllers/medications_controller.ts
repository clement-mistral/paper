import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import MedicationService, { type MedicationInput } from '#domains/sante/services/medication_service'
import RoutineService from '#domains/routine/services/routine_service'
import { medicationValidator, prescriptionValidator } from '#domains/sante/validators/medication'

/**
 * « Médicaments » fiche (Santé): the person's own medications, their
 * stock (taken through a habit) and their prescription.
 */
@inject()
export default class MedicationsController {
  constructor(
    private medications: MedicationService,
    private routine: RoutineService
  ) {}

  async index({ inertia, auth }: HttpContext) {
    const userId = auth.getUserOrFail().id
    const habits = await this.routine.habits(userId)
    return inertia.render('fiches/medicaments/index', {
      medications: await this.medications.list(userId, habits),
      habits,
    })
  }

  async store({ request, response, session, auth }: HttpContext) {
    const userId = auth.getUserOrFail().id
    const input = await this.input(userId, await request.validateUsing(medicationValidator))
    await this.medications.create(userId, input)
    session.flash('success', `« ${input.name} » ajouté`)
    return response.redirect().back()
  }

  async update({ request, response, params, auth }: HttpContext) {
    const userId = auth.getUserOrFail().id
    const input = await this.input(userId, await request.validateUsing(medicationValidator))
    await this.medications.update(userId, Number(params.id), input)
    return response.redirect().back()
  }

  async restock({ response, params, session, auth }: HttpContext) {
    const medication = await this.medications.restock(auth.getUserOrFail().id, Number(params.id))
    session.flash('success', `Boîte de ${medication.name} ajoutée au stock`)
    return response.redirect().back()
  }

  async prescription({ request, response, params, auth }: HttpContext) {
    const input = await request.validateUsing(prescriptionValidator)
    await this.medications.renewPrescription(auth.getUserOrFail().id, Number(params.id), input)
    return response.redirect().back()
  }

  async destroy({ response, params, auth }: HttpContext) {
    await this.medications.delete(auth.getUserOrFail().id, Number(params.id))
    return response.redirect().back()
  }

  /**
   * The habit is one of the person's own, or a new one « Prendre <nom> ».
   */
  private async input(
    userId: number,
    { newHabit, ...input }: MedicationInput & { newHabit?: boolean }
  ): Promise<MedicationInput> {
    if (newHabit) {
      const habit = await this.routine.addHabit(userId, `Prendre ${input.name}`)
      return { ...input, habitId: habit.id }
    }
    if (input.habitId) {
      const habits = await this.routine.habits(userId)
      if (!habits.some((habit) => habit.id === input.habitId)) {
        throw new Exception('Habitude inconnue', { status: 422 })
      }
    }
    return input
  }
}
