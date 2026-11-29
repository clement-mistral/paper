import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import ShoppingService from '#domains/lists/services/shopping_service'
import UsualShoppingService from '#domains/lists/services/usual_shopping_service'
import PantryService from '#domains/menu/services/pantry_service'
import {
  prepareShoppingValidator,
  usualShoppingValidator,
} from '#domains/lists/validators/shopping'
import type { UsualShoppingChoice } from '#shared/types/lists'

function key(label: string): string {
  return label.trim().toLowerCase()
}

/**
 * The usual groceries and « Préparer les courses ».
 */
@inject()
export default class UsualShoppingController {
  constructor(
    private usual: UsualShoppingService,
    private shopping: ShoppingService,
    private pantry: PantryService
  ) {}

  /**
   * Each usual item, with what is already waiting on the list and what
   * the cupboards still hold (a hint: the person decides).
   */
  async prepare({ inertia }: HttpContext) {
    const [usual, shopping, pantry] = await Promise.all([
      this.usual.list(),
      this.shopping.list(),
      this.pantry.list(),
    ])
    const onList = new Set(shopping.filter((item) => !item.checked).map((item) => key(item.label)))
    const inStock = new Set(
      pantry
        .filter((row) => row.freshness !== 'expired' && (row.quantity === null || row.quantity > 0))
        .map((row) => key(row.name))
    )
    const items: UsualShoppingChoice[] = usual.map((item) => ({
      ...item,
      onList: onList.has(key(item.label)),
      inStock: inStock.has(key(item.label)),
    }))
    return inertia.render('lists/prepare', { items })
  }

  async addPicked({ request, response, session }: HttpContext) {
    const { ids } = await request.validateUsing(prepareShoppingValidator)
    const added = await this.usual.prepare(ids)
    session.flash(
      'success',
      added === 0
        ? 'Tout était déjà sur la liste'
        : `${added} article${added > 1 ? 's' : ''} ajouté${added > 1 ? 's' : ''} aux courses`
    )
    return response.redirect().toRoute('lists')
  }

  async store({ request, response }: HttpContext) {
    const { labels } = await request.validateUsing(usualShoppingValidator)
    await this.usual.add(labels)
    return response.redirect().back()
  }

  async destroy({ params, response }: HttpContext) {
    await this.usual.remove(Number(params.id))
    return response.redirect().back()
  }
}
