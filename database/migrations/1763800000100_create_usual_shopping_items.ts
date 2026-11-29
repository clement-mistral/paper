import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * The household's usual groceries (« courses habituelles »): what it
 * buys again and again. « Préparer les courses » shows them to pick what
 * has run out, and adds those to the shopping list. A label is kept once,
 * whatever its case.
 */
export default class extends BaseSchema {
  protected tableName = 'usual_shopping_items'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('label', 120).notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
    this.schema.raw(
      'create unique index usual_shopping_items_label_unique on usual_shopping_items (lower(label))'
    )
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
