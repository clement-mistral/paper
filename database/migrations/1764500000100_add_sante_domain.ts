import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * A fifth domain, Santé (teal): the tables that store a domain accept it.
 * Going back files what was Santé under Maison.
 */
const COLUMNS: Array<[string, string, string]> = [
  ['transactions', 'domain', 'budget'],
  ['shopping_items', 'reason_domain', 'menu'],
  ['tasks', 'domain', 'maison'],
  ['contracts', 'domain', 'maison'],
]

function check(table: string, column: string, domains: string[]): string {
  const list = domains.map((domain) => `'${domain}'`).join(', ')
  return `alter table ${table} add constraint ${table}_${column}_check check (${column} in (${list}))`
}

export default class extends BaseSchema {
  async up() {
    for (const [table, column] of COLUMNS) {
      this.schema.raw(`alter table ${table} drop constraint if exists ${table}_${column}_check`)
      this.schema.raw(check(table, column, ['budget', 'maison', 'auto', 'menu', 'sante']))
    }
  }

  async down() {
    for (const [table, column] of COLUMNS) {
      this.schema.raw(`update ${table} set ${column} = 'maison' where ${column} = 'sante'`)
      this.schema.raw(`alter table ${table} drop constraint if exists ${table}_${column}_check`)
      this.schema.raw(check(table, column, ['budget', 'maison', 'auto', 'menu']))
    }
  }
}
