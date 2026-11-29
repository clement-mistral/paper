import { RecurringIncomeSchema } from '#database/schema'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Account from '#domains/budget/models/account'

export default class RecurringIncome extends RecurringIncomeSchema {
  @belongsTo(() => Account)
  declare account: BelongsTo<typeof Account>
}
