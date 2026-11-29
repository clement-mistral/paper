import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Documents: links to files kept elsewhere (Proton Drive), or plain web
 * links, attached to a personal project or a fiche. Nothing is stored in
 * the app but the link.
 *
 * The attachment is polymorphic (`attachable_type`, `attachable_id`): a
 * trigger on each attachable table deletes its documents with it, also
 * when it goes in a cascade (a home and its equipment).
 *
 * The links of personal projects become their documents (kind `link`).
 */
const ATTACHABLES: Array<[string, string]> = [
  ['personal_project', 'personal_projects'],
  ['account', 'accounts'],
  ['envelope', 'envelopes'],
  ['recipe', 'recipes'],
  ['vehicle', 'vehicles'],
  ['home', 'homes'],
  ['equipment', 'equipment'],
  ['home_project', 'projects'],
  ['claim', 'claims'],
  ['meter', 'meters'],
  ['contract', 'contracts'],
  ['subscription', 'subscriptions'],
  ['bill', 'bills'],
]

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('documents', (table) => {
      table.increments('id').notNullable()
      table.string('attachable_type', 30).notNullable()
      table.integer('attachable_id').notNullable()
      table.text('url').notNullable()
      table.string('title', 200).nullable()
      /** See DOCUMENT_KINDS: `quote`, `invoice`… or `link`. */
      table.string('kind', 20).notNullable().defaultTo('other')
      table.integer('created_by_id').nullable().references('users.id').onDelete('SET NULL')

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['attachable_type', 'attachable_id'])
    })

    this.schema.raw(`
      create function delete_attached_documents() returns trigger as $$
      begin
        delete from documents where attachable_type = TG_ARGV[0] and attachable_id = OLD.id;
        return OLD;
      end;
      $$ language plpgsql
    `)
    for (const [type, table] of ATTACHABLES) {
      this.schema.raw(
        `create trigger ${table}_delete_documents after delete on ${table}
         for each row execute function delete_attached_documents('${type}')`
      )
    }

    this.schema.raw(`
      insert into documents (attachable_type, attachable_id, url, title, kind, created_at, updated_at)
      select 'personal_project', personal_project_id, url, title,
             case when url ~* '^https?://([a-z0-9-]+\\.)*proton\\.me/' then 'other' else 'link' end,
             created_at, updated_at
      from personal_project_links
    `)
    this.schema.dropTable('personal_project_links')
  }

  async down() {
    this.schema.createTable('personal_project_links', (table) => {
      table.increments('id').notNullable()
      table
        .integer('personal_project_id')
        .notNullable()
        .references('personal_projects.id')
        .onDelete('CASCADE')
      table.text('url').notNullable()
      table.string('title', 200).nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
    this.schema.raw(`
      insert into personal_project_links (personal_project_id, url, title, created_at, updated_at)
      select attachable_id, url, title, created_at, updated_at
      from documents where attachable_type = 'personal_project'
    `)
    for (const [, table] of ATTACHABLES) {
      this.schema.raw(`drop trigger if exists ${table}_delete_documents on ${table}`)
    }
    this.schema.raw('drop function if exists delete_attached_documents()')
    this.schema.dropTable('documents')
  }
}
