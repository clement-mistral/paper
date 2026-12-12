import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import app from '@adonisjs/core/services/app'
import { urlFor } from '@adonisjs/core/services/url_builder'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import AccountService from '#domains/budget/services/account_service'
import EnvelopeService from '#domains/budget/services/envelope_service'
import TransactionService from '#domains/budget/services/transaction_service'
import { today, toIsoDate } from '#support/dates'
import { Browser } from '#tests/helpers/browser'
import type { EnvelopeSummary, MoneyOverview, MoneyTab } from '#shared/types/budget'

function send(browser: Browser, method: string, url: string, body: unknown = {}) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: JSON.stringify(body),
  })
}

/** The 2nd of a month `back` months ago: always inside that month. */
const monthsAgo = (back: number) =>
  toIsoDate(today().startOf('month').minus({ months: back }).plus({ days: 1 }))

test.group('Budget | smoothed envelopes', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('a fill-up every other month is counted over the window, not the month', async ({
    assert,
  }) => {
    await User.create({ email: 'smooth@paper.local', password: 'secret123' })
    const browser = new Browser()
    await browser.login('smooth@paper.local', 'secret123')
    await browser.request(urlFor('money'))

    const accounts = await app.container.make(AccountService)
    const envelopes = await app.container.make(EnvelopeService)
    const transactions = await app.container.make(TransactionService)
    const account = await accounts.create({ name: 'Compte courant', type: 'checking' })

    const created = await send(browser, 'POST', urlFor('envelopes.store'), {
      name: 'Carburant',
      monthlyBudget: '60',
      budgetMonths: '3',
    })
    assert.equal(created.status, 302)
    const [fuel] = await envelopes.list()
    assert.include(fuel, { budgetMonths: 3, monthlyBudgetCents: 6_000, allowanceCents: 18_000 })

    await db.transaction(async (trx) => {
      const fillUp = (cents: number, day: string) =>
        transactions.recordExpense(
          {
            label: 'Plein',
            amountCents: cents,
            occurredOn: day,
            envelopeId: fuel.id,
            accountId: account.id,
          },
          trx
        )
      await fillUp(5_000, monthsAgo(3)) // out of the window
      await fillUp(4_000, monthsAgo(2))
      await fillUp(9_000, monthsAgo(0))
    })

    const [after] = await envelopes.list()
    assert.include(after, { spentCents: 13_000, monthSpentCents: 9_000 })

    const page = await browser.page(urlFor('money'))
    const overview = page.props.overview as MoneyOverview
    assert.equal(page.props.view as MoneyTab, 'mois')
    // 180 € over three months, 40 € already spent before this month.
    assert.equal(overview.budgetedThisMonthCents, 14_000)
    const card = overview.envelopes.find((e) => e.id === fuel.id) as EnvelopeSummary
    assert.equal(card.allowanceCents - card.spentCents, 5_000)

    await send(browser, 'PUT', urlFor('envelopes.update', { id: fuel.id }), {
      name: 'Carburant',
      monthlyBudget: '60',
      budgetMonths: '1',
    })
    const [monthly] = await envelopes.list()
    assert.include(monthly, { allowanceCents: 6_000, spentCents: 9_000 })

    const refused = await send(browser, 'PUT', urlFor('envelopes.update', { id: fuel.id }), {
      name: 'Carburant',
      budgetMonths: '5',
    })
    assert.equal(refused.status, 302)
    const [unchanged] = await envelopes.list()
    assert.equal(unchanged.budgetMonths, 1)
  })

  test('Argent opens on the month, and on savings or incomes from the URL', async ({ assert }) => {
    await User.create({ email: 'tabs@paper.local', password: 'secret123' })
    const browser = new Browser()
    await browser.login('tabs@paper.local', 'secret123')
    for (const [query, view] of [
      ['', 'mois'],
      ['?vue=epargne', 'epargne'],
      ['?vue=revenus', 'revenus'],
      ['?vue=nimporte', 'mois'],
    ]) {
      const page = await browser.page(`${urlFor('money')}${query}`)
      assert.equal(page.props.view, view)
    }
  })
})
