import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import User from '#models/user'
import { today } from '#support/dates'
import { Browser } from '#tests/helpers/browser'
import type { SavingsGoalRow } from '#shared/types/budget'

function send(browser: Browser, method: string, url: string, body: unknown = {}) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: JSON.stringify(body),
  })
}

async function goalsOf(browser: Browser) {
  const page = await browser.page(urlFor('money'))
  return page.props.savingsGoals as SavingsGoalRow[]
}

test.group('Budget | savings goals', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('set money aside, take some back, never more than saved', async ({ assert }) => {
    await User.create({ email: 'goals@paper.local', password: 'secret123' })
    const browser = new Browser()
    await browser.login('goals@paper.local', 'secret123')
    await browser.request(urlFor('money'))

    const month = today().plus({ months: 3 }).toFormat('yyyy-MM')
    await send(browser, 'POST', urlFor('savings_goals.store'), {
      label: 'Vacances',
      target: '2 000',
      targetMonth: month,
    })
    let [goal] = await goalsOf(browser)
    assert.include(goal, {
      label: 'Vacances',
      targetCents: 200_000,
      targetMonth: month,
      savedCents: 0,
    })
    assert.equal(goal.monthsLeft, 4)
    assert.equal(goal.monthlyCents, 50_000)

    await send(browser, 'POST', urlFor('savings_goals.entries.store', { id: goal.id }), {
      amount: '600',
    })
    await send(browser, 'POST', urlFor('savings_goals.entries.store', { id: goal.id }), {
      amount: '100',
      withdraw: true,
    })
    const tooMuch = await send(
      browser,
      'POST',
      urlFor('savings_goals.entries.store', { id: goal.id }),
      {
        amount: '1 000',
        withdraw: true,
      }
    )
    assert.notEqual(tooMuch.status, 200)
    ;[goal] = await goalsOf(browser)
    assert.equal(goal.savedCents, 50_000)
    assert.equal(goal.leftCents, 150_000)
    assert.deepEqual(
      goal.entries.map((entry) => entry.amountCents),
      [-10_000, 60_000]
    )

    await send(
      browser,
      'DELETE',
      urlFor('savings_goals.entries.destroy', { id: goal.id, entryId: goal.entries[0].id })
    )
    ;[goal] = await goalsOf(browser)
    assert.equal(goal.savedCents, 60_000)

    await send(browser, 'DELETE', urlFor('savings_goals.destroy', { id: goal.id }))
    assert.lengthOf(await goalsOf(browser), 0)
  })
})
