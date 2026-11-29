import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Recurring incomes (salary, allowances, rent received): an amount on a
 * day of each month, recorded on that day as an income of the account
 * (`source_type = 'recurring_income'`), and counted in the end of month
 * forecast before that.
 */
export default class extends BaseSchema {
  protected tableName = 'recurring_incomes'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('label', 120).notNullable()
      table.integer('amount_cents').notNullable()
      /** 1 to 31; clamped to the end of short months. */
      table.smallint('day_of_month').notNullable()
      table.integer('account_id').nullable().references('accounts.id').onDelete('SET NULL')
      /** The next day it is due, moved forward once recorded. */
      table.date('next_on').notNullable()
      table.boolean('is_active').notNullable().defaultTo(true)
      table.text('notes').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
