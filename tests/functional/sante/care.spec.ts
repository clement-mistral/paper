import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import User from '#models/user'
import Account from '#domains/budget/models/account'
import Transaction from '#domains/budget/models/transaction'
import { today, toIsoDate } from '#support/dates'
import { Browser } from '#tests/helpers/browser'
import type { CareExpenseRow, CareSummary } from '#shared/types/sante'

function send(browser: Browser, method: string, url: string, body: unknown = {}) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: JSON.stringify(body),
  })
}

async function careOf(browser: Browser) {
  const page = await browser.page(urlFor('care.index'))
  return {
    cares: page.props.cares as CareExpenseRow[],
    summary: page.props.summary as CareSummary,
  }
}

async function moneyRows() {
  const rows = await Transaction.query().orderBy('id')
  return rows.map((row) => [row.label, row.amountCents, row.domain, row.sourceType])
}

test.group('Santé | care and refunds', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('the expense, then each refund, go into Argent', async ({ assert }) => {
    await User.create({ email: 'soins@paper.local', password: 'secret123' })
    await Account.create({ name: 'Courant', type: 'checking', isDefault: true })
    const browser = new Browser()
    await browser.login('soins@paper.local', 'secret123')
    await browser.request(urlFor('care.index'))

    const day = toIsoDate(today().minus({ days: 3 }))
    const created = await send(browser, 'POST', urlFor('care.store'), {
      label: 'Dentiste',
      occurredOn: day,
      amount: '60',
      patient: 'Léa',
      secu: '16,50',
      mutuelle: '30',
      record: true,
    })
    assert.equal(created.status, 302)

    const too = await send(browser, 'POST', urlFor('care.store'), {
      label: 'Trop',
      occurredOn: day,
      amount: '10',
      secu: '20',
    })
    assert.notEqual(too.status, 200)

    let { cares, summary } = await careOf(browser)
    assert.lengthOf(cares, 1)
    const [care] = cares
    assert.equal(care.leftCents, 1350)
    assert.equal(care.waitingCents, 4650)
    assert.equal(care.waitingDays, 3)
    assert.isTrue(care.recorded)
    assert.equal(summary.waitingCents, 4650)
    assert.deepEqual(await moneyRows(), [['Dentiste (Léa)', -6000, 'sante', 'care_expense']])

    await send(browser, 'POST', urlFor('care.receive', { id: care.id }), { payer: 'secu' })
    await send(browser, 'POST', urlFor('care.receive', { id: care.id }), {
      payer: 'mutuelle',
      amount: '28,50',
    })
    const twice = await send(browser, 'POST', urlFor('care.receive', { id: care.id }), {
      payer: 'secu',
    })
    assert.notEqual(twice.status, 200)
    ;({ cares, summary } = await careOf(browser))
    assert.equal(cares[0].waitingCents, 0)
    assert.isNull(cares[0].waitingDays)
    assert.equal(cares[0].leftCents, 1500)
    assert.deepEqual(summary, {
      waitingCents: 0,
      yearPaidCents: 6000,
      yearRefundedCents: 4500,
    })
    assert.deepEqual(await moneyRows(), [
      ['Dentiste (Léa)', -6000, 'sante', 'care_expense'],
      ['Remboursement Sécu · Dentiste', 1650, 'sante', 'care_refund_secu'],
      ['Remboursement Mutuelle · Dentiste', 2850, 'sante', 'care_refund_mutuelle'],
    ])

    await send(browser, 'DELETE', urlFor('care.unreceive', { id: care.id, payer: 'mutuelle' }))
    ;({ cares } = await careOf(browser))
    assert.equal(cares[0].waitingCents, 2850)
    assert.lengthOf(await moneyRows(), 2)

    await send(browser, 'PUT', urlFor('care.update', { id: care.id }), {
      label: 'Dentiste détartrage',
      occurredOn: day,
      amount: '70',
      patient: 'Léa',
      secu: '99',
      mutuelle: '30',
    })
    ;({ cares } = await careOf(browser))
    assert.equal(cares[0].secu?.cents, 1650, 'a refund received keeps its amount')
    assert.equal(cares[0].mutuelle?.cents, 3000)
    const [expense] = await moneyRows()
    assert.deepEqual(expense, ['Dentiste détartrage (Léa)', -7000, 'sante', 'care_expense'])

    await send(browser, 'DELETE', urlFor('care.destroy', { id: care.id }))
    assert.lengthOf(await moneyRows(), 0)
    ;({ cares } = await careOf(browser))
    assert.lengthOf(cares, 0)
  })

  test('kept out of Argent when asked', async ({ assert }) => {
    await User.create({ email: 'hors@paper.local', password: 'secret123' })
    const browser = new Browser()
    await browser.login('hors@paper.local', 'secret123')
    await browser.request(urlFor('care.index'))
    await send(browser, 'POST', urlFor('care.store'), {
      label: 'Lunettes',
      occurredOn: toIsoDate(today()),
      amount: '250',
      mutuelle: '150',
      record: false,
    })
    const { cares } = await careOf(browser)
    assert.isFalse(cares[0].recorded)
    assert.lengthOf(await moneyRows(), 0)
  })
})
