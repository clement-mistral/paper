import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Savings goals (« Vacances, 2 000 € pour juillet »): a target, an
 * optional month to reach it, and what was set aside for it (entries,
 * a withdrawal being negative). Kept apart from the accounts, so that one
 * savings account can hold several goals without counting twice.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('savings_goals', (table) => {
      table.increments('id').notNullable()
      table.string('label', 120).notNullable()
      table.integer('target_cents').notNullable()
      /** First day of the month to reach it by, or none. */
      table.date('target_on').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
    this.schema.createTable('savings_goal_entries', (table) => {
      table.increments('id').notNullable()
      table
        .integer('savings_goal_id')
        .notNullable()
        .references('savings_goals.id')
        .onDelete('CASCADE')
      /** Positive: set aside; negative: taken back. */
      table.integer('amount_cents').notNullable()
      table.date('occurred_on').notNullable()
      table.integer('created_by_id').nullable().references('users.id').onDelete('SET NULL')

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['savings_goal_id'])
    })
  }

  async down() {
    this.schema.dropTable('savings_goal_entries')
    this.schema.dropTable('savings_goals')
  }
}
