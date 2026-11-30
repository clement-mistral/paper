import { SavingsGoalSchema } from '#database/schema'
import { hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import SavingsGoalEntry from '#domains/budget/models/savings_goal_entry'

export default class SavingsGoal extends SavingsGoalSchema {
  @hasMany(() => SavingsGoalEntry)
  declare entries: HasMany<typeof SavingsGoalEntry>
}
