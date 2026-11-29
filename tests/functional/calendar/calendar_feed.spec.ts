import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import User from '#models/user'
import AccountService from '#domains/budget/services/account_service'
import RecurringIncomeService from '#domains/budget/services/recurring_income_service'
import TaskService from '#domains/lists/services/task_service'
import { toIsoDate, today } from '#support/dates'
import { Browser } from '#tests/helpers/browser'
import type { CalendarFeedPanel } from '#shared/types/calendar'

async function member(email: string) {
  await User.create({ email, password: 'secret123' })
  const browser = new Browser()
  await browser.login(email, 'secret123')
  await browser.request(urlFor('profile.show'))
  return browser
}

async function panelOf(browser: Browser) {
  const page = await browser.page(urlFor('profile.show'))
  return page.props.calendar as CalendarFeedPanel
}

function send(browser: Browser, method: string, url: string) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: '{}',
  })
}

/** What a calendar app does: no session, just the link. */
async function read(link: string) {
  return new Browser().request(new URL(link).pathname)
}

async function statusOf(link: string) {
  const response = await read(link)
  return response.status
}

test.group('Calendar subscription (iCal)', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('a secret link gives the Agenda to any calendar app', async ({ assert }) => {
    const browser = await member('ical@paper.local')
    assert.deepEqual(await panelOf(browser), { link: null, lastReadAt: null })

    const tasks = await app.container.make(TaskService)
    const tomorrow = toIsoDate(today().plus({ days: 1 }))
    await tasks.create({
      title: 'Contrôle technique, Clio',
      dueOn: tomorrow,
      dueTime: '10:30',
      domain: 'auto',
    })
    const done = await tasks.create({ title: 'Déjà fait', dueOn: tomorrow, domain: 'maison' })
    await tasks.toggle(done.id)
    const accounts = await app.container.make(AccountService)
    const account = await accounts.create({ name: 'Compte courant', type: 'checking' })
    const incomes = await app.container.make(RecurringIncomeService)
    await incomes.create({
      label: 'Salaire',
      amountCents: 245_000,
      dayOfMonth: 28,
      accountId: account.id,
    })

    const created = await send(browser, 'POST', urlFor('calendar.store'))
    assert.equal(created.status, 302)
    const { link } = await panelOf(browser)
    assert.match(link!, /^http.*\/calendrier\/[A-Za-z0-9_-]{32}\.ics$/)

    const response = await read(link!)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type')!, /^text\/calendar/)
    const ics = await response.text()
    assert.include(ics, 'SUMMARY:Contrôle technique\\, Clio')
    assert.include(ics, `DTSTART;TZID=Europe/Paris:${tomorrow.replace(/-/g, '')}T103000`)
    assert.include(ics, 'SUMMARY:Salaire')
    assert.notInclude(ics, 'Déjà fait', 'done tasks are left out')

    const after = await panelOf(browser)
    assert.isNotNull(after.lastReadAt, 'the read is noted')
  })

  test('a changed or disabled link stops working; a wrong one gives nothing', async ({
    assert,
  }) => {
    const browser = await member('rotate@paper.local')
    await send(browser, 'POST', urlFor('calendar.store'))
    const before = await panelOf(browser)
    const first = before.link!

    await send(browser, 'POST', urlFor('calendar.store'))
    const renewed = await panelOf(browser)
    const second = renewed.link!
    assert.notEqual(second, first)
    assert.equal(await statusOf(first), 404)
    assert.equal(await statusOf(second), 200)

    await send(browser, 'DELETE', urlFor('calendar.destroy'))
    assert.equal(await statusOf(second), 404)
    assert.deepEqual(await panelOf(browser), { link: null, lastReadAt: null })

    const guess = await new Browser().request('/calendrier/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA.ics')
    assert.equal(guess.status, 404)
    const notIcs = await new Browser().request('/calendrier/../profil')
    assert.notEqual(notIcs.status, 200)
  })
})
