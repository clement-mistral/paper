import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Care paid by the household (« Soins » fiche, Santé): a consultation,
 * glasses, a dentist… and what the Sécurité sociale and the mutuelle
 * should pay back, until it is received. The expense and each refund are
 * recorded in Budget (`care_expense`, `care_refund_secu`,
 * `care_refund_mutuelle`).
 */
export default class extends BaseSchema {
  protected tableName = 'care_expenses'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('label', 120).notNullable()
      table.date('occurred_on').notNullable()
      table.integer('amount_cents').notNullable()
      /** Who it was for (« Léa »), free text: children have no account. */
      table.string('patient', 80).nullable()
      /** Expected from the Sécurité sociale; the amount received once it is. */
      table.integer('secu_cents').nullable()
      table.date('secu_received_on').nullable()
      table.integer('mutuelle_cents').nullable()
      table.date('mutuelle_received_on').nullable()
      table.text('notes').nullable()
      table.integer('created_by_id').nullable().references('users.id').onDelete('SET NULL')

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['occurred_on'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
