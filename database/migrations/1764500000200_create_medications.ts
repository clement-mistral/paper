import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * A person's medications (« Médicaments » fiche, Santé), private to them.
 * The stock goes down each day its habit (« Prendre mon traitement ») is
 * checked, by `units_per_day`; Paper says how many days are left and
 * whether to go to the pharmacy or to the doctor for a new prescription.
 */
export default class extends BaseSchema {
  protected tableName = 'medications'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE')
      table.string('name', 120).notNullable()
      /** Checking this habit is taking the medication. */
      table.integer('habit_id').nullable().references('habits.id').onDelete('SET NULL')
      /** Units (pills, doses) taken each day the habit is checked. */
      table.smallint('units_per_day').notNullable().defaultTo(1)
      /** Units left at home. */
      table.integer('stock').notNullable().defaultTo(0)
      /** Units in a box: what « J'ai acheté une boîte » adds. */
      table.integer('box_size').nullable()
      /** Warned this many days before running out. */
      table.smallint('alert_days').notNullable().defaultTo(7)
      /** Boxes the prescription still gives at the pharmacy; null: not followed. */
      table.smallint('renewals_left').nullable()
      /** Last day the prescription is valid; null: not followed. */
      table.date('prescription_until').nullable()
      table.text('notes').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['user_id'])
      table.index(['habit_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
