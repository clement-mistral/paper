import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import emitter from '@adonisjs/core/services/emitter'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import ShoppingItem from '#domains/lists/models/shopping_item'
import type { Domain } from '#shared/types/domain'
import { SHOPPING_AISLES, type ShoppingAisle, type ShoppingItemRow } from '#shared/types/lists'
import { aisleKey, guessAisle } from '#domains/lists/aisles'
import { currentUserId } from '#support/actor'

export type ShoppingItemInput = {
  label: string
  ingredientId?: number | null
  quantity?: number | null
  unit?: string | null
  /** Why it is on the list (« Courses habituelles »). */
  reason?: string | null
}

/**
 * Public service of the Lists module for the shopping list. Other domains
 * fill it (a planned meal adds its ingredients).
 */
export default class ShoppingService {
  /**
   * Unchecked items first, then the ones checked during the last 24 hours.
   */
  async list(): Promise<ShoppingItemRow[]> {
    const items = await ShoppingItem.query()
      .where((query) =>
        query
          .whereNull('checked_at')
          .orWhere('checked_at', '>', DateTime.now().minus({ hours: 24 }).toSQL()!)
      )
      .orderByRaw('checked_at is not null')
      .orderBy('created_at')
    const remembered = await this.rememberedAisles(items.map((item) => item.label))
    return items.map((item) => ({
      id: item.id,
      label: item.label,
      aisle: remembered.get(aisleKey(item.label)) ?? guessAisle(item.label),
      quantity: item.quantity,
      unit: item.unit,
      reasonDomain: item.reasonDomain,
      reason: item.reason,
      checked: item.checkedAt !== null,
      checkedById: item.checkedAt === null ? null : item.checkedById,
    }))
  }

  /**
   * Files an item in an aisle, and every item with the same label from
   * now on (by its normalized key).
   */
  async setAisle(id: number, aisle: ShoppingAisle) {
    const item = await ShoppingItem.findOrFail(id)
    await db.rawQuery(
      `insert into shopping_aisles (label_key, aisle, created_at, updated_at)
       values (?, ?, now(), now())
       on conflict (label_key) do update set aisle = excluded.aisle, updated_at = now()`,
      [aisleKey(item.label), aisle]
    )
  }

  /** The aisles in the order of the household's shop (the usual one by default). */
  async aisleOrder(): Promise<ShoppingAisle[]> {
    const rows = await db.from('shopping_aisle_order').orderBy('position').select('aisle')
    const known = rows
      .map((row) => row.aisle as ShoppingAisle)
      .filter((aisle) => SHOPPING_AISLES.includes(aisle))
    /** Aisles added since the order was saved go where they usually are. */
    return [...known, ...SHOPPING_AISLES.filter((aisle) => !known.includes(aisle))]
  }

  async setAisleOrder(order: ShoppingAisle[]) {
    const complete = [...new Set(order)].filter((aisle) => SHOPPING_AISLES.includes(aisle))
    await db.transaction(async (trx) => {
      await trx.from('shopping_aisle_order').delete()
      await trx.table('shopping_aisle_order').multiInsert(
        complete.map((aisle, position) => ({
          aisle,
          position,
          created_at: new Date(),
          updated_at: new Date(),
        }))
      )
    })
  }

  private async rememberedAisles(labels: string[]): Promise<Map<string, ShoppingAisle>> {
    const keys = [...new Set(labels.map(aisleKey))]
    if (keys.length === 0) return new Map()
    const rows = await db
      .from('shopping_aisles')
      .whereIn('label_key', keys)
      .select('label_key', 'aisle')
    return new Map(rows.map((row) => [row.label_key as string, row.aisle as ShoppingAisle]))
  }

  async pendingCount(): Promise<number> {
    const row = await db
      .from('shopping_items')
      .whereNull('checked_at')
      .count('* as total')
      .firstOrFail()
    return Number(row.total)
  }

  async add(items: ShoppingItemInput[], trx: TransactionClientContract): Promise<ShoppingItem[]> {
    const created: ShoppingItem[] = []
    for (const item of items) {
      const row = await ShoppingItem.create(
        {
          label: item.label,
          ingredientId: item.ingredientId ?? null,
          quantity: item.quantity ?? null,
          unit: item.unit ?? null,
          reason: item.reason ?? null,
        },
        { client: trx }
      )
      created.push(row)
    }
    return created
  }

  /**
   * Adds items on behalf of another domain. Idempotent: an item already
   * added for the same source and label is skipped.
   */
  async addFromSource(
    items: ShoppingItemInput[],
    source: { type: string; id: number; domain: Domain; reason: string }
  ) {
    for (const item of items) {
      await db.rawQuery(
        `insert into shopping_items
          (label, ingredient_id, quantity, unit, reason_domain, reason, source_type, source_id, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, now(), now())
         on conflict (source_type, source_id, label) where source_type is not null do nothing`,
        [
          item.label,
          item.ingredientId ?? null,
          item.quantity ?? null,
          item.unit ?? null,
          source.domain,
          source.reason,
          source.type,
          source.id,
        ]
      )
    }
  }

  /**
   * Removes what another domain added (a cancelled meal).
   */
  async removeForSource(sourceType: string, sourceId: number, trx: TransactionClientContract) {
    await ShoppingItem.query({ client: trx }).where({ sourceType, sourceId }).delete()
  }

  /**
   * Removes what another domain added and was not bought yet (a meal
   * taken off the week): what is checked stays, it is in the stock.
   */
  async removeOpenForSource(sourceType: string, sourceId: number) {
    await ShoppingItem.query().where({ sourceType, sourceId }).whereNull('checked_at').delete()
  }

  async removeMany(ids: number[], trx: TransactionClientContract) {
    await ShoppingItem.query({ client: trx }).whereIn('id', ids).delete()
  }

  /**
   * Checks or unchecks an item; `lists:shopping_checked` lets Menu put
   * what was bought in the stock (and take it back when unchecked).
   */
  async toggle(id: number) {
    const item = await ShoppingItem.findOrFail(id)
    await this.setChecked(id, item.checkedAt === null)
  }

  /**
   * Sets the state explicitly: replaying it (an action queued offline) is
   * harmless, and nothing happens when the item is already in that state.
   */
  async setChecked(id: number, checked: boolean) {
    const item = await ShoppingItem.findOrFail(id)
    if ((item.checkedAt !== null) === checked) return
    item.checkedAt = checked ? DateTime.now() : null
    item.checkedById = item.checkedAt ? currentUserId() : null
    await item.save()
    await emitter.emit('lists:shopping_checked', {
      itemId: item.id,
      label: item.label,
      ingredientId: item.ingredientId,
      quantity: item.quantity,
      unit: item.unit,
      checked: item.checkedAt !== null,
    })
  }

  async remove(id: number) {
    const item = await ShoppingItem.findOrFail(id)
    await item.delete()
  }

  async clearChecked() {
    await ShoppingItem.query().whereNotNull('checked_at').delete()
  }
}
