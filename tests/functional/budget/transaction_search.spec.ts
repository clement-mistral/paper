import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import AccountService from '#domains/budget/services/account_service'
import EnvelopeService from '#domains/budget/services/envelope_service'
import TransactionService from '#domains/budget/services/transaction_service'
import { TRANSACTIONS_PER_PAGE } from '#views/money_view'
import { Browser } from '#tests/helpers/browser'
import type { TransactionSearch } from '#shared/types/budget'

async function setup() {
  await User.create({ email: 'search@paper.local', password: 'secret123' })
  const browser = new Browser()
  await browser.login('search@paper.local', 'secret123')
  const accounts = await app.container.make(AccountService)
  const envelopes = await app.container.make(EnvelopeService)
  const transactions = await app.container.make(TransactionService)
  const current = await accounts.create({ name: 'Compte courant', type: 'checking' })
  const savings = await accounts.create({ name: 'Livret A', type: 'savings' })
  const groceries = await envelopes.create({ name: 'Courses' })
  await db.transaction(async (trx) => {
    const expense = (label: string, cents: number, day: string, envelopeId: number | null) =>
      transactions.recordExpense(
        { label, amountCents: cents, occurredOn: day, envelopeId, accountId: current.id },
        trx
      )
    await expense('Leclerc Drive', 8_450, '2026-10-03', groceries.id)
    await expense('Épicerie du coin', 1_250, '2026-10-12', groceries.id)
    await expense('Station essence', 6_000, '2026-11-02', null)
    await expense('Leclerc', 3_210, '2026-11-15', groceries.id)
    await transactions.recordIncome(
      { label: 'Salaire', amountCents: 245_000, occurredOn: '2026-11-01', accountId: current.id },
      trx
    )
    await transactions.transfer(
      {
        fromAccountId: current.id,
        toAccountId: savings.id,
        amountCents: 50_000,
        occurredOn: '2026-11-05',
      },
      trx
    )
  })
  return { browser, current, savings, groceries }
}

async function searchWith(browser: Browser, query: string) {
  const page = await browser.page(`${urlFor('money.transactions')}${query}`)
  return page.props.search as TransactionSearch
}

const labels = (search: TransactionSearch) => search.rows.map((row) => row.label)

test.group('Budget | all transactions, searched and filtered', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('by words without accents, or by amount', async ({ assert }) => {
    const { browser } = await setup()

    const leclerc = await searchWith(browser, '?q=leclerc')
    assert.deepEqual(labels(leclerc), ['Leclerc', 'Leclerc Drive'])
    assert.equal(leclerc.spentCents, 11_660)

    assert.deepEqual(
      labels(await searchWith(browser, '?q=epicerie')),
      ['Épicerie du coin'],
      'epicerie'
    )
    assert.deepEqual(labels(await searchWith(browser, '?q=12,50')), ['Épicerie du coin'], 'amount')
    assert.deepEqual(
      labels(await searchWith(browser, '?q=12%2C50')),
      ['Épicerie du coin'],
      'encoded'
    )
    assert.deepEqual(
      labels(await searchWith(browser, '?q=station%20ess')),
      ['Station essence'],
      'two words'
    )
  })

  test('by month, envelope (or none), account and type; transfers in no sum', async ({
    assert,
  }) => {
    const { browser, savings, groceries } = await setup()

    const november = await searchWith(browser, '?mois=2026-11')
    assert.equal(november.count, 5, 'four of the month and the two legs of the transfer')
    assert.equal(november.spentCents, 9_210)
    assert.equal(november.incomeCents, 245_000)

    assert.deepEqual(labels(await searchWith(browser, `?enveloppe=${groceries.id}&mois=2026-10`)), [
      'Épicerie du coin',
      'Leclerc Drive',
    ])
    assert.includeMembers(labels(await searchWith(browser, '?enveloppe=aucune&type=depenses')), [
      'Station essence',
    ])
    const transfers = await searchWith(browser, '?type=virements')
    assert.lengthOf(transfers.rows, 2, 'both legs of the transfer')
    assert.equal(transfers.spentCents + transfers.incomeCents, 0, 'in no sum')
    const onSavings = await searchWith(browser, `?compte=${savings.id}`)
    assert.lengthOf(onSavings.rows, 1)
    assert.deepEqual(labels(await searchWith(browser, '?type=entrees')), ['Salaire'])

    const wrong = await searchWith(browser, '?mois=2026-13&type=tout')
    assert.equal(wrong.count, 7, 'a wrong filter is dropped, not refused')
  })

  test('one page at a time, newest first', async ({ assert }) => {
    const { browser, current } = await setup()
    const transactions = await app.container.make(TransactionService)
    await db.transaction(async (trx) => {
      for (let index = 0; index < TRANSACTIONS_PER_PAGE; index++) {
        await transactions.recordExpense(
          {
            label: `Café ${index}`,
            amountCents: 300,
            occurredOn: '2026-09-01',
            envelopeId: null,
            accountId: current.id,
          },
          trx
        )
      }
    })
    const first = await searchWith(browser, '')
    assert.equal(first.pages, 2)
    assert.lengthOf(first.rows, TRANSACTIONS_PER_PAGE)
    assert.equal(first.rows[0].label, 'Leclerc')
    const second = await searchWith(browser, '?page=2')
    assert.lengthOf(second.rows, 7)
    assert.equal(second.count, TRANSACTIONS_PER_PAGE + 7)
  })
})
