import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import User from '#models/user'
import DeadlineReminders from '#domains/notifications/services/deadline_reminders'
import SearchView from '#views/search_view'
import { today } from '#support/dates'
import { Browser } from '#tests/helpers/browser'
import type { AgendaOverview } from '#shared/types/agenda'
import type { HouseholdDateRow } from '#shared/types/maison'

function send(browser: Browser, method: string, url: string, body: unknown = {}) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: JSON.stringify(body),
  })
}

async function datesOf(browser: Browser) {
  const page = await browser.page(urlFor('household_dates.index'))
  return page.props.dates as HouseholdDateRow[]
}

test.group('Maison | household dates', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('kept every year: the list, the Agenda, the reminders, the search', async ({ assert }) => {
    await User.create({ email: 'dates@paper.local', password: 'secret123' })
    const browser = new Browser()
    await browser.login('dates@paper.local', 'secret123')
    await browser.request(urlFor('household_dates.index'))

    const soon = today().plus({ days: 3 })
    const later = today().plus({ days: 40 })
    const created = await send(browser, 'POST', urlFor('household_dates.store'), {
      label: 'Anniversaire de Léa',
      kind: 'birthday',
      day: soon.day,
      month: soon.month,
      year: soon.year - 35,
    })
    assert.equal(created.status, 302)
    await send(browser, 'POST', urlFor('household_dates.store'), {
      label: 'Fête des grands-mères',
      kind: 'celebration',
      day: later.day,
      month: later.month,
    })
    const wrong = await send(browser, 'POST', urlFor('household_dates.store'), {
      label: 'Impossible',
      kind: 'other',
      day: 31,
      month: 4,
    })
    assert.notEqual(wrong.status, 200)

    const dates = await datesOf(browser)
    assert.deepEqual(
      dates.map((date) => [date.label, date.nextOn, date.daysUntil, date.years]),
      [
        ['Anniversaire de Léa', soon.toISODate(), 3, 35],
        ['Fête des grands-mères', later.toISODate(), 40, null],
      ]
    )

    const agenda = await browser.page(urlFor('agenda'))
    const items = (agenda.props.agenda as AgendaOverview).days.flatMap((day) => day.items)
    const birthday = items.find((item) => item.kind === 'date')
    assert.equal(birthday?.title, 'Anniversaire de Léa · 35 ans')
    assert.equal(birthday?.date, soon.toISODate())

    const reminders = await app.container.make(DeadlineReminders)
    const deadlines = await reminders.deadlines(today())
    const reminder = deadlines.find((deadline) => deadline.key.startsWith('household_date:'))
    assert.equal(reminder?.key, `household_date:${dates[0].id}:${soon.toISODate()}`)
    assert.equal(reminder?.title, 'Anniversaire de Léa (35 ans)')

    const search = await app.container.make(SearchView)
    const found = await search.search('lea', 0)
    assert.include(
      found.results.map((result) => result.group),
      'Dates'
    )

    await send(browser, 'DELETE', urlFor('household_dates.destroy', { id: dates[0].id }))
    const left = await datesOf(browser)
    assert.deepEqual(
      left.map((date) => date.label),
      ['Fête des grands-mères']
    )
  })
})
