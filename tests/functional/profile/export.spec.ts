import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import PersonalProject from '#domains/projects/models/personal_project'
import DocumentService from '#domains/documents/services/document_service'
import TransactionService from '#domains/budget/services/transaction_service'
import CalendarFeedService from '#services/calendar_feed_service'
import { Browser } from '#tests/helpers/browser'

type Export = {
  format: string
  household: Array<{ id: number; fullName: string | null }>
  exportedBy: { email: string }
  tables: Record<string, Array<Record<string, unknown>>>
}

test.group('Profil | exporting the data', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('everything to keep, without secrets nor what is private to others', async ({ assert }) => {
    const me = await User.create({
      email: 'me@paper.local',
      fullName: 'Camille',
      password: 'secret123',
    })
    const lea = await User.create({
      email: 'lea@paper.local',
      fullName: 'Léa',
      password: 'secret123',
    })
    const mine = await PersonalProject.create({
      userId: me.id,
      title: 'Mon projet',
      status: 'idea',
      shared: false,
    })
    const shared = await PersonalProject.create({
      userId: lea.id,
      title: 'Projet partagé',
      status: 'idea',
      shared: true,
    })
    const secret = await PersonalProject.create({
      userId: lea.id,
      title: 'Surprise pour Camille',
      status: 'idea',
      shared: false,
    })
    const documents = await app.container.make(DocumentService)
    await documents.add(lea.id, 'personal_project', secret.id, {
      url: 'https://drive.proton.me/urls/SECRET#k',
      title: 'Cadeau',
      kind: 'other',
    })
    for (const [userId, note] of [
      [me.id, 'ma journée'],
      [lea.id, 'journée de Léa'],
    ] as const) {
      await db.table('daily_reviews').insert({
        user_id: userId,
        day: '2026-11-20',
        money_confirmed: true,
        note,
        created_at: new Date(),
        updated_at: new Date(),
      })
    }
    const feeds = await app.container.make(CalendarFeedService)
    const token = await feeds.renew(me.id)

    const browser = new Browser()
    await browser.login('me@paper.local', 'secret123')
    const response = await browser.request(urlFor('export.json'))
    assert.equal(response.status, 200)
    assert.match(
      response.headers.get('content-disposition')!,
      /attachment; filename="paper-export-/
    )
    const text = await response.text()
    assert.notInclude(text, me.password, 'no password hash')
    assert.notInclude(text, token, 'no calendar link')
    assert.notInclude(text, 'Surprise pour Camille')
    assert.notInclude(text, 'SECRET')
    assert.notInclude(text, 'journée de Léa')

    const data = JSON.parse(text) as Export
    assert.equal(data.format, 'paper-export')
    assert.equal(data.exportedBy.email, 'me@paper.local')
    assert.deepEqual(
      data.household.map((member) => member.fullName),
      ['Camille', 'Léa']
    )
    assert.notProperty(data.household[1], 'email')
    assert.sameMembers(
      data.tables.personal_projects.map((project) => project.title),
      [mine.title, shared.title]
    )
    assert.deepEqual(
      data.tables.daily_reviews.map((review) => review.note),
      ['ma journée']
    )
    assert.property(data.tables, 'transactions')
    assert.notProperty(data.tables, 'users')
    assert.notProperty(data.tables, 'calendar_feeds')
  })

  test('the transactions for a spreadsheet; nothing without signing in', async ({ assert }) => {
    await User.create({ email: 'csv@paper.local', password: 'secret123' })
    const transactions = await app.container.make(TransactionService)
    await db.transaction((trx) =>
      transactions.recordExpense(
        {
          label: 'Courses; marché "bio"',
          amountCents: 8_450,
          occurredOn: '2026-11-21',
          envelopeId: null,
          accountId: null,
        },
        trx
      )
    )
    const anonymous = await new Browser().request(urlFor('export.transactions'))
    assert.notEqual(anonymous.status, 200)

    const browser = new Browser()
    await browser.login('csv@paper.local', 'secret123')
    const response = await browser.request(urlFor('export.transactions'))
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type')!, /^text\/csv/)
    const bytes = new Uint8Array(await response.arrayBuffer())
    assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf], 'BOM for Excel')
    const lines = new TextDecoder().decode(bytes.slice(3)).split('\r\n')
    assert.equal(lines[0], 'Date;Libellé;Montant;Type;Enveloppe;Compte;Domaine')
    assert.equal(lines[1], '2026-11-21;"Courses; marché ""bio""";-84,50;dépense;;;budget')
  })
})
