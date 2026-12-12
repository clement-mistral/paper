import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * « Projets » leaves Paper for an app of its own: its projects, notes,
 * tasks and documents go. Their expenses stay in Argent (transactions of
 * source `personal_project`). Dropping a table fires no delete trigger,
 * so the documents are deleted first.
 *
 * `down` gives back empty tables.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(`delete from documents where attachable_type = 'personal_project'`)
    this.schema.dropTable('personal_project_tasks')
    this.schema.dropTable('personal_project_notes')
    this.schema.dropTable('personal_projects')
  }

  async down() {
    this.schema.createTable('personal_projects', (table) => {
      table.increments('id').notNullable()
      table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE')
      table.string('title', 120).notNullable()
      table.text('description').nullable()
      table.string('status', 10).notNullable().defaultTo('idea')
      table.boolean('shared').notNullable().defaultTo(false)
      table.integer('budget_cents').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['user_id', 'status'])
    })

    this.schema.createTable('personal_project_notes', (table) => {
      table.increments('id').notNullable()
      table
        .integer('personal_project_id')
        .notNullable()
        .references('personal_projects.id')
        .onDelete('CASCADE')
      table.text('body').notNullable()
      table.integer('created_by_id').nullable().references('users.id').onDelete('SET NULL')

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })

    this.schema.createTable('personal_project_tasks', (table) => {
      table.increments('id').notNullable()
      table
        .integer('personal_project_id')
        .notNullable()
        .references('personal_projects.id')
        .onDelete('CASCADE')
      table.string('title', 200).notNullable()
      table.integer('position').notNullable().defaultTo(0)
      table.timestamp('done_at').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })

    this.schema.raw(
      `create trigger personal_projects_delete_documents after delete on personal_projects
       for each row execute function delete_attached_documents('personal_project')`
    )
  }
}
