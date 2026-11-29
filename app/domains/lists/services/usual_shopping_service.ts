import db from '@adonisjs/lucid/services/db'
import ShoppingService from '#domains/lists/services/shopping_service'
import type { UsualShoppingItemRow } from '#shared/types/lists'
import { inject } from '@adonisjs/core'

/** Shown next to what « Préparer les courses » put on the list. */
export const USUAL_REASON = 'Courses habituelles'

const collator = new Intl.Collator('fr', { sensitivity: 'base' })

function key(label: string): string {
  return label.trim().toLowerCase()
}

/**
 * The household's usual groceries, and « Préparer les courses »: what is
 * picked among them goes on the shopping list, once.
 */
@inject()
export default class UsualShoppingService {
  constructor(private shopping: ShoppingService) {}

  async list(): Promise<UsualShoppingItemRow[]> {
    const rows = await db.from('usual_shopping_items').select('id', 'label')
    /** In French order (« Œufs » among the O), whatever the database's collation. */
    return rows
      .map((row) => ({ id: row.id as number, label: row.label as string }))
      .sort((a, b) => collator.compare(a.label, b.label))
  }

  /**
   * Saves labels as usual; one already saved (whatever its case) is kept
   * as it is.
   */
  async add(labels: string[]) {
    const seen = new Set<string>()
    for (const raw of labels) {
      const label = raw.trim()
      if (label === '' || seen.has(key(label))) continue
      seen.add(key(label))
      await db.rawQuery(
        `insert into usual_shopping_items (label, created_at, updated_at)
         values (?, now(), now())
         on conflict ((lower(label))) do nothing`,
        [label]
      )
    }
  }

  async remove(id: number) {
    await db.from('usual_shopping_items').where('id', id).delete()
  }

  /**
   * Puts the picked items on the shopping list, except those already
   * waiting there. Returns how many were added.
   */
  async prepare(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0
    const picked = await db
      .from('usual_shopping_items')
      .whereIn('id', ids)
      .orderBy('id')
      .select('label')
    return db.transaction(async (trx) => {
      const open = await trx.from('shopping_items').whereNull('checked_at').select('label')
      const waiting = new Set(open.map((row) => key(row.label)))
      const missing = picked.filter((row) => !waiting.has(key(row.label)))
      await this.shopping.add(
        missing.map((row) => ({ label: row.label, reason: USUAL_REASON })),
        trx
      )
      return missing.length
    })
  }
}
