import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Aisles of the shopping list: the aisle chosen for a label (by its
 * normalized key, so « Lait » and « lait » share it), and the order of the
 * aisles in the household's shop.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('shopping_aisles', (table) => {
      table.increments('id').notNullable()
      table.string('label_key', 120).notNullable().unique()
      table.string('aisle', 30).notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
    this.schema.createTable('shopping_aisle_order', (table) => {
      table.increments('id').notNullable()
      table.string('aisle', 30).notNullable().unique()
      table.smallint('position').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable('shopping_aisle_order')
    this.schema.dropTable('shopping_aisles')
  }
}
