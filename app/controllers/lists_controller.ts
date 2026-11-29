import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import ShoppingService from '#domains/lists/services/shopping_service'
import TaskService from '#domains/lists/services/task_service'
import UsualShoppingService from '#domains/lists/services/usual_shopping_service'
import PantryService from '#domains/menu/services/pantry_service'
import { shoppingCheckValidator, shoppingItemValidator } from '#domains/lists/validators/shopping'

@inject()
export default class ListsController {
  constructor(
    private shopping: ShoppingService,
    private tasks: TaskService,
    private pantry: PantryService,
    private usual: UsualShoppingService
  ) {}

  async index({ inertia }: HttpContext) {
    const [shopping, tasks, pantry, usual] = await Promise.all([
      this.shopping.list(),
      this.tasks.list(),
      this.pantry.list(),
      this.usual.list(),
    ])
    /** `usual`: to show which items of the list are saved as usual (★). */
    return inertia.render('lists', { shopping, tasks, pantry, usual })
  }

  async store({ request, response }: HttpContext) {
    const { label } = await request.validateUsing(shoppingItemValidator)
    await db.transaction((trx) => this.shopping.add([{ label }], trx))
    return response.redirect().back()
  }

  async toggle({ params, request, response }: HttpContext) {
    const { checked } = await request.validateUsing(shoppingCheckValidator)
    if (checked === undefined) await this.shopping.toggle(Number(params.id))
    else await this.shopping.setChecked(Number(params.id), checked)
    return response.redirect().back()
  }

  async destroy({ params, response }: HttpContext) {
    await this.shopping.remove(Number(params.id))
    return response.redirect().back()
  }

  async clearChecked({ response }: HttpContext) {
    await this.shopping.clearChecked()
    return response.redirect().back()
  }
}
