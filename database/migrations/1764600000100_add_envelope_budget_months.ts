import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * A smoothed budget: the monthly amount of an envelope counted over the
 * last `budget_months` months (the current one included), for expenses
 * that do not come every month (fuel, bills every two months).
 */
export default class extends BaseSchema {
  protected tableName = 'envelopes'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.smallint('budget_months').notNullable().defaultTo(1)
    })
    this.schema.raw(
      'alter table envelopes add constraint envelopes_budget_months_check check (budget_months in (1, 2, 3, 6, 12))'
    )
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('budget_months')
    })
  }
}
