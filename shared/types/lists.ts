import type { Domain } from './domain.js'

/**
 * The aisles of a shop, in their usual order (each household can reorder
 * them to its own shop).
 */
export const SHOPPING_AISLES = [
  'fruits_legumes',
  'boulangerie',
  'boucherie',
  'cremerie',
  'epicerie_salee',
  'epicerie_sucree',
  'boissons',
  'surgeles',
  'hygiene',
  'entretien',
  'autre',
] as const

export type ShoppingAisle = (typeof SHOPPING_AISLES)[number]

export const shoppingAisleLabels: Record<ShoppingAisle, string> = {
  fruits_legumes: 'Fruits et légumes',
  boulangerie: 'Boulangerie',
  boucherie: 'Boucherie, poissonnerie',
  cremerie: 'Crèmerie, œufs',
  epicerie_salee: 'Épicerie salée',
  epicerie_sucree: 'Épicerie sucrée',
  boissons: 'Boissons',
  surgeles: 'Surgelés',
  hygiene: 'Hygiène',
  entretien: 'Entretien',
  autre: 'Autres',
}

export type ShoppingItemRow = {
  id: number
  label: string
  /** Remembered for this label, else guessed from its words. */
  aisle: ShoppingAisle
  quantity: number | null
  unit: string | null
  reasonDomain: Domain | null
  reason: string | null
  checked: boolean
  /** Who checked it, when the household has several people. */
  checkedById: number | null
}

/** One of the household's usual groceries. */
export type UsualShoppingItemRow = {
  id: number
  label: string
}

/** In « Préparer les courses »: is it already on the list, or in stock? */
export type UsualShoppingChoice = UsualShoppingItemRow & {
  onList: boolean
  inStock: boolean
}

export const RECURRENCES = ['daily', 'weekly', 'monthly', 'yearly'] as const

export type Recurrence = (typeof RECURRENCES)[number]

export type TaskRow = {
  id: number
  title: string
  dueOn: string | null
  dueTime: string | null
  domain: Domain | null
  recurrence: Recurrence | null
  recurrenceInterval: number
  done: boolean
  /** Who did it. */
  doneById: number | null
  overdue: boolean
  /** Created by another domain (a bill to pay…). */
  automatic: boolean
  itemCount: number
  itemDoneCount: number
  /** Household chore shown in the « Ménage » section of the home. */
  isChore: boolean
  room: string | null
  /** When the previous occurrence was done, `YYYY-MM-DD`. */
  lastDoneOn: string | null
}

export type TaskDetail = TaskRow & {
  notes: string | null
  items: Array<{ id: number; label: string; done: boolean }>
  /** Link to the item behind an automatic task. */
  source: { label: string; href: string } | null
}
