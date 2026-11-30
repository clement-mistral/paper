import db from '@adonisjs/lucid/services/db'
import { TRADE_SOURCE, TRANSFER_SOURCE } from '#domains/budget/services/transaction_service'
import { appVersion } from '#support/release'

/**
 * What the household shares: every row of these tables. Table names are
 * constants of this file, never input.
 */
const HOUSEHOLD_TABLES = [
  'accounts',
  'envelopes',
  'transactions',
  'transfers',
  'recurring_incomes',
  'savings_goals',
  'savings_goal_entries',
  'holdings',
  'investment_operations',
  'investment_plans',
  'vehicles',
  'fuel_logs',
  'maintenances',
  'homes',
  'equipment',
  'equipment_maintenances',
  'electrical_circuits',
  'meters',
  'meter_readings',
  'projects',
  'project_items',
  'claims',
  'contracts',
  'bills',
  'subscriptions',
  'household_dates',
  'care_expenses',
  'recipes',
  'recipe_ingredients',
  'ingredients',
  'ingredient_substitutions',
  'meal_plans',
  'pantry_items',
  'tasks',
  'task_items',
  'shopping_items',
  'usual_shopping_items',
  'shopping_aisles',
  'shopping_aisle_order',
  'capture_aliases',
] as const

/**
 * Read model of « Vos données »: a full copy of the household's data
 * for the person asking (JSON), and the transactions for a spreadsheet
 * (CSV). Left out: secrets (passwords, tokens, the calendar link,
 * invitations, push subscriptions), what is private to another person
 * (their projects, reviews, habits and medications), internal caches (news, quotes,
 * import drafts, logs). Read only.
 */
export default class ExportView {
  async json(userId: number): Promise<string> {
    const projects = await db
      .from('personal_projects')
      .where((query) => query.where('user_id', userId).orWhere('shared', true))
      .orderBy('id')
    const projectIds = projects.map((project) => project.id as number)
    const habits = await db.from('habits').where('user_id', userId).orderBy('id')
    const habitIds = habits.map((habit) => habit.id as number)

    const tables: Record<string, unknown[]> = {}
    for (const table of HOUSEHOLD_TABLES) {
      tables[table] = await db.from(table).orderBy('id')
    }
    tables.documents = await db
      .from('documents')
      .where((query) =>
        query
          .whereNot('attachable_type', 'personal_project')
          .orWhereIn('attachable_id', projectIds.length > 0 ? projectIds : [0])
      )
      .orderBy('id')
    tables.personal_projects = projects
    tables.personal_project_notes = await db
      .from('personal_project_notes')
      .whereIn('personal_project_id', projectIds.length > 0 ? projectIds : [0])
      .orderBy('id')
    tables.personal_project_tasks = await db
      .from('personal_project_tasks')
      .whereIn('personal_project_id', projectIds.length > 0 ? projectIds : [0])
      .orderBy('id')
    tables.habits = habits
    tables.habit_checks = await db
      .from('habit_checks')
      .whereIn('habit_id', habitIds.length > 0 ? habitIds : [0])
      .orderBy('id')
    tables.daily_reviews = await db.from('daily_reviews').where('user_id', userId).orderBy('day')
    tables.medications = await db.from('medications').where('user_id', userId).orderBy('id')

    const members = await db.from('users').select('id', 'full_name', 'email').orderBy('id')
    const me = members.find((member) => member.id === userId)

    return JSON.stringify(
      {
        format: 'paper-export',
        version: 1,
        app: await appVersion(),
        exportedAt: new Date().toISOString(),
        exportedBy: { id: userId, fullName: me?.full_name ?? null, email: me?.email ?? null },
        /** The other members: their name only. */
        household: members.map((member) => ({
          id: member.id,
          fullName: member.full_name,
        })),
        tables,
      },
      null,
      2
    )
  }

  /**
   * The transactions for a French spreadsheet: `;` between fields, a
   * comma in amounts, a BOM so that Excel reads the accents.
   */
  async transactionsCsv(): Promise<string> {
    const rows = await db
      .from('transactions')
      .leftJoin('envelopes', 'envelopes.id', 'transactions.envelope_id')
      .leftJoin('accounts', 'accounts.id', 'transactions.account_id')
      .select(
        'transactions.occurred_on',
        'transactions.label',
        'transactions.amount_cents',
        'transactions.source_type',
        'transactions.domain',
        'envelopes.name as envelope',
        'accounts.name as account'
      )
      .orderBy('transactions.occurred_on')
      .orderBy('transactions.id')
    const header = ['Date', 'Libellé', 'Montant', 'Type', 'Enveloppe', 'Compte', 'Domaine']
    const lines = rows.map((row) => {
      const cents = Number(row.amount_cents)
      const transfer = row.source_type === TRANSFER_SOURCE || row.source_type === TRADE_SOURCE
      return [
        isoDay(row.occurred_on),
        row.label,
        frenchAmount(cents),
        transfer ? 'virement' : cents < 0 ? 'dépense' : 'entrée',
        row.envelope ?? '',
        row.account ?? '',
        row.domain ?? '',
      ]
        .map(csvField)
        .join(';')
    })
    return `${BOM}${[header.join(';'), ...lines].join('\r\n')}\r\n`
  }
}

/** Byte order mark: tells Excel the file is UTF-8 (accents). */
const BOM = String.fromCharCode(0xfeff)

function isoDay(value: unknown): string {
  if (value instanceof Date) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
  }
  return String(value).slice(0, 10)
}

/** `-8450` → `-84,50`. */
export function frenchAmount(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const absolute = Math.abs(cents)
  return `${sign}${Math.floor(absolute / 100)},${String(absolute % 100).padStart(2, '0')}`
}

/** Quoted when it holds a separator, a quote or a new line. */
export function csvField(value: unknown): string {
  const text = String(value ?? '')
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}
