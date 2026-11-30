import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * The household's dates (« Dates » fiche): birthdays, wedding
 * anniversaries, celebrations… one day of the year, every year. The year,
 * when known, gives an age (« 35 ans »). Shown in the Agenda and reminded
 * like the other deadlines.
 */
export default class extends BaseSchema {
  protected tableName = 'household_dates'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('label', 120).notNullable()
      /** `birthday`, `wedding`, `celebration` or `other`. */
      table.string('kind', 20).notNullable().defaultTo('birthday')
      table.smallint('month').notNullable()
      table.smallint('day').notNullable()
      table.smallint('year').nullable()
      table.text('notes').nullable()
      table.integer('created_by_id').nullable().references('users.id').onDelete('SET NULL')

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['month', 'day'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
