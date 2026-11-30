import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Transaction from '#domains/budget/models/transaction'
import AccountService from '#domains/budget/services/account_service'
import EnvelopeService from '#domains/budget/services/envelope_service'
import RecurringIncomeService from '#domains/budget/services/recurring_income_service'
import TransactionService from '#domains/budget/services/transaction_service'
import BillService from '#domains/maison/services/bill_service'
import { fromIsoDate, toIsoDate, today } from '#support/dates'
import { Browser } from '#tests/helpers/browser'
import type { DailyReview } from '#shared/types/routine'

async function setup() {
  await User.create({ email: 'edit@paper.local', password: 'secret123' })
  const browser = new Browser()
  await browser.login('edit@paper.local', 'secret123')
  await browser.request(urlFor('money'))
  const accounts = await app.container.make(AccountService)
  const envelopes = await app.container.make(EnvelopeService)
  const current = await accounts.create({ name: 'Compte courant', type: 'checking' })
  const joint = await accounts.create({ name: 'Compte joint', type: 'checking' })
  const groceries = await envelopes.create({ name: 'Courses' })
  const energy = await envelopes.create({ name: 'Énergie' })
  return { browser, current, joint, groceries, energy }
}

function put(browser: Browser, id: number, body: Record<string, unknown>) {
  return browser.request(urlFor('money.transactions.update', { id }), {
    method: 'PUT',
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: JSON.stringify(body),
  })
}

test.group('Budget | correcting a transaction', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('a typed expense: everything, and it stays an expense', async ({ assert }) => {
    const { browser, joint, groceries } = await setup()
    const transactions = await app.container.make(TransactionService)
    const expense = await db.transaction((trx) =>
      transactions.recordExpense(
        {
          label: 'Leclrc',
          amountCents: 8_400,
          occurredOn: '2026-11-20',
          envelopeId: null,
          accountId: null,
        },
        trx
      )
    )
    const response = await put(browser, expense.id, {
      label: 'Leclerc',
      amount: '84,50',
      occurredOn: '2026-11-21',
      envelopeId: groceries.id,
      accountId: joint.id,
    })
    assert.equal(response.status, 302)
    await expense.refresh()
    assert.equal(expense.label, 'Leclerc')
    assert.equal(expense.amountCents, -8_450)
    assert.equal(toIsoDate(expense.occurredOn), '2026-11-21')
    assert.equal(expense.envelopeId, groceries.id)
    assert.equal(expense.accountId, joint.id)
  })

  test('a salary recorded on its own: corrected, and shown in the review', async ({ assert }) => {
    const { browser, current } = await setup()
    const incomes = await app.container.make(RecurringIncomeService)
    const day = toIsoDate(today())
    await incomes.create({
      label: 'Salaire',
      amountCents: 245_000,
      dayOfMonth: today().day,
      accountId: current.id,
      firstOn: day,
    })
    await incomes.recordDue(today())
    const salary = await Transaction.findByOrFail('source_type', 'recurring_income')

    const page = await browser.page(urlFor('reviews.show', { day }))
    const review = page.props.review as DailyReview
    assert.deepEqual(
      review.incomes.map((row) => [row.label, row.amountCents, row.editing]),
      [['Salaire', 245_000, 'full']]
    )
    assert.isDefined(page.props.options)

    await put(browser, salary.id, {
      label: 'Salaire',
      amount: '2 512,30',
      occurredOn: day,
      envelopeId: null,
      accountId: current.id,
    })
    await salary.refresh()
    assert.equal(salary.amountCents, 251_230, 'still money in')
    assert.equal(await incomes.recordDue(today()), 0, 'not recorded again')
  })

  test('from a fiche: only its envelope; a transfer: nothing', async ({ assert }) => {
    const { browser, current, joint, energy } = await setup()
    const bills = await app.container.make(BillService)
    const transactions = await app.container.make(TransactionService)
    const bill = await bills.create({ provider: 'EDF', amountCents: 8_900, dueOn: '2026-11-25' })
    await bills.markPaid(bill.id, '2026-11-25')
    const paid = await Transaction.query()
      .where({ sourceType: 'bill', sourceId: bill.id })
      .firstOrFail()

    await put(browser, paid.id, {
      label: 'Autre chose',
      amount: '1',
      occurredOn: '2026-01-01',
      envelopeId: energy.id,
      accountId: joint.id,
    })
    await paid.refresh()
    assert.equal(paid.envelopeId, energy.id, 'filed in its envelope')
    assert.equal(paid.amountCents, -8_900, 'its amount follows the bill')
    assert.equal(paid.label, 'Facture EDF')
    assert.equal(toIsoDate(paid.occurredOn), '2026-11-25')

    await db.transaction((trx) =>
      transactions.transfer(
        {
          fromAccountId: current.id,
          toAccountId: joint.id,
          amountCents: 10_000,
          occurredOn: '2026-11-26',
        },
        trx
      )
    )
    const leg = await Transaction.query().where('source_type', 'transfer').firstOrFail()
    const refused = await put(browser, leg.id, {
      label: 'Virement',
      amount: '999',
      occurredOn: '2026-11-26',
      envelopeId: null,
      accountId: current.id,
    })
    assert.notEqual(refused.status, 200)
    await leg.refresh()
    assert.equal(Math.abs(leg.amountCents), 10_000, 'unchanged')
    assert.equal(fromIsoDate('2026-11-26').toISODate(), toIsoDate(leg.occurredOn))
  })
})
