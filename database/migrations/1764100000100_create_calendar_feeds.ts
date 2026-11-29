import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * A person's calendar subscription (iCal): a secret link that a calendar
 * app reads without signing in. One per person; changing it makes the old
 * link stop working. `last_read_at` tells the person it is being read.
 */
export default class extends BaseSchema {
  protected tableName = 'calendar_feeds'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('user_id').notNullable().unique().references('users.id').onDelete('CASCADE')
      table.string('token', 64).notNullable().unique()
      table.timestamp('last_read_at').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
