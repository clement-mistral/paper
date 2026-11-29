import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import User from '#models/user'
import Transaction from '#domains/budget/models/transaction'
import AccountService from '#domains/budget/services/account_service'
import EnvelopeService from '#domains/budget/services/envelope_service'
import RecurringIncomeService, {
  nextIncomeDate,
} from '#domains/budget/services/recurring_income_service'
import Subscription from '#domains/maison/models/subscription'
import BillService from '#domains/maison/services/bill_service'
import SubscriptionService from '#domains/maison/services/subscription_service'
import ForecastView from '#views/forecast_view'
import { fromIsoDate, toIsoDate, today } from '#support/dates'
import { Browser } from '#tests/helpers/browser'
import type { AgendaOverview } from '#shared/types/agenda'
import type { RecurringIncomeRow } from '#shared/types/budget'

function send(browser: Browser, method: string, url: string, body: unknown = {}) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: JSON.stringify(body),
  })
}

test.group('Budget | recurring incomes', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('the day of the month falls back on the end of short months', ({ assert }) => {
    assert.equal(toIsoDate(nextIncomeDate(31, fromIsoDate('2027-02-10'))), '2027-02-28')
    assert.equal(toIsoDate(nextIncomeDate(31, fromIsoDate('2027-03-01'))), '2027-03-31')
    assert.equal(toIsoDate(nextIncomeDate(5, fromIsoDate('2027-03-06'))), '2027-04-05')
  })

  test('typed once in Argent, announced in the Agenda, recorded once on its day', async ({
    assert,
  }) => {
    await User.create({ email: 'salary@paper.local', password: 'secret123' })
    const browser = new Browser()
    await browser.login('salary@paper.local', 'secret123')
    await browser.request(urlFor('money'))
    const accounts = await app.container.make(AccountService)
    const account = await accounts.create({ name: 'Compte courant', type: 'checking' })
    const incomes = await app.container.make(RecurringIncomeService)

    const created = await send(browser, 'POST', urlFor('recurring_incomes.store'), {
      label: 'Salaire',
      amount: '2 450,50',
      dayOfMonth: 28,
      accountId: account.id,
    })
    assert.equal(created.status, 302)
    const page = await browser.page(urlFor('money'))
    const [salary] = page.props.recurringIncomes as RecurringIncomeRow[]
    assert.include(salary, { label: 'Salaire', amountCents: 245_050, dayOfMonth: 28 })
    assert.isTrue(salary.nextOn > toIsoDate(today()), 'from tomorrow on')

    const agenda = await browser.page(
      `${urlFor('agenda')}?vue=mois&mois=${salary.nextOn.slice(0, 7)}`
    )
    const items = (agenda.props.agenda as AgendaOverview).days.flatMap((day) => day.items)
    assert.isTrue(items.some((item) => item.kind === 'income' && item.date === salary.nextOn))

    const payday = fromIsoDate(salary.nextOn)
    assert.equal(await incomes.recordDue(payday), 1)
    assert.equal(await incomes.recordDue(payday), 0, 'not twice')
    const recorded = await Transaction.query().where('source_type', 'recurring_income')
    assert.deepEqual(
      recorded.map((row) => [row.label, row.amountCents, toIsoDate(row.occurredOn)]),
      [['Salaire', 245_050, salary.nextOn]]
    )
    const [after] = await incomes.list()
    assert.equal(after.nextOn, toIsoDate(nextIncomeDate(28, payday.plus({ days: 1 }))))

    await send(browser, 'DELETE', urlFor('recurring_incomes.destroy', { id: salary.id }))
    assert.lengthOf(await incomes.list(), 0)
    assert.lengthOf(
      await Transaction.query().where('source_type', 'recurring_income'),
      1,
      'what was received stays'
    )
  })

  test('the end of month forecast adds what comes and takes what goes, once', async ({
    assert,
  }) => {
    const day = fromIsoDate('2030-03-10')
    const accounts = await app.container.make(AccountService)
    const envelopes = await app.container.make(EnvelopeService)
    const incomes = await app.container.make(RecurringIncomeService)
    const subscriptions = await app.container.make(SubscriptionService)
    const bills = await app.container.make(BillService)

    const current = await accounts.create({
      name: 'Compte courant',
      type: 'checking',
      openingBalance: 100_000,
    })
    const savings = await accounts.create({
      name: 'Livret A',
      type: 'savings',
      openingBalance: 500_000,
    })
    const leisure = await envelopes.create({ name: 'Loisirs', monthlyBudget: 30_000 })
    await envelopes.create({ name: 'Courses', monthlyBudget: 20_000 })

    await incomes.create({
      label: 'Salaire',
      amountCents: 200_000,
      dayOfMonth: 25,
      accountId: current.id,
      firstOn: '2030-03-25',
    })
    await incomes.create({
      label: 'Intérêts',
      amountCents: 1_000,
      dayOfMonth: 20,
      accountId: savings.id,
      firstOn: '2030-03-20',
    })
    const netflix = await subscriptions.create({
      name: 'Netflix',
      priceCents: 1_500,
      frequency: 'monthly',
      billingDay: 15,
      envelopeId: leisure.id,
    })
    await Subscription.query().where('id', netflix.id).update({ next_billing_on: '2030-03-15' })
    await bills.create({ provider: 'EDF', amountCents: 8_000, dueOn: '2030-03-18' })
    await bills.create({ provider: 'Eau', amountCents: 3_000, dueOn: '2030-04-02' })

    const view = await app.container.make(ForecastView)
    const forecast = await view.month(day)

    assert.equal(forecast.endOn, '2030-03-31')
    assert.isTrue(forecast.hasCurrentAccount)
    assert.equal(forecast.todayCents, 100_000, 'current accounts only')
    assert.equal(forecast.incomeCents, 200_000, 'the savings interest goes elsewhere')
    assert.equal(forecast.debitsCents, 1_500)
    assert.equal(forecast.billsCents, 8_000, 'the April bill waits')
    assert.equal(forecast.envelopesCents, 30_000 - 1_500 + 20_000, 'Netflix not counted twice')
    assert.equal(forecast.endCents, 100_000 + 200_000 - 1_500 - 8_000 - 48_500)
    assert.deepEqual(
      forecast.upcoming.map((event) => [event.date, event.label, event.cents]),
      [
        ['2030-03-15', 'Netflix', -1_500],
        ['2030-03-18', 'Facture EDF', -8_000],
        ['2030-03-25', 'Salaire', 200_000],
      ]
    )
  })
})
