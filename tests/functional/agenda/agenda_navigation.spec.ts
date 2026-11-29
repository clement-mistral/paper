import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import User from '#models/user'
import TaskService from '#domains/lists/services/task_service'
import { fromIsoDate, toIsoDate, today } from '#support/dates'
import { Browser } from '#tests/helpers/browser'
import type { AgendaOverview } from '#shared/types/agenda'

async function signedIn() {
  await User.create({ email: 'agenda@paper.local', password: 'secret123' })
  const browser = new Browser()
  await browser.login('agenda@paper.local', 'secret123')
  return browser
}

async function agendaAt(browser: Browser, query: string) {
  const page = await browser.page(`${urlFor('agenda')}${query}`)
  return page.props.agenda as AgendaOverview
}

test.group('Agenda | moving in time', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('14 days from today, or from any day; a wrong day shows today', async ({ assert }) => {
    const browser = await signedIn()
    const now = toIsoDate(today())

    const current = await agendaAt(browser, '')
    assert.equal(current.view, 'days')
    assert.equal(current.start, now)
    assert.equal(current.today, now)
    assert.lengthOf(current.days, 14)
    assert.isNull(current.month)

    const later = toIsoDate(today().plus({ days: 14 }))
    const next = await agendaAt(browser, `?du=${later}`)
    assert.equal(next.start, later)
    assert.equal(next.end, toIsoDate(today().plus({ days: 27 })))

    for (const wrong of ['?du=2026-02-31', '?du=hier', '?du=1990-01-01', '?vue=semaine']) {
      const fallback = await agendaAt(browser, wrong)
      assert.equal(fallback.start, now, wrong)
    }
  })

  test('a month as whole weeks, Monday to Sunday, with its items', async ({ assert }) => {
    const browser = await signedIn()
    const tasks = await app.container.make(TaskService)
    const month = today().plus({ months: 2 }).toFormat('yyyy-MM')
    await tasks.create({ title: 'Contrôle technique', dueOn: `${month}-10`, domain: 'auto' })

    const shown = await agendaAt(browser, `?vue=mois&mois=${month}`)
    assert.equal(shown.view, 'month')
    assert.equal(shown.month, month)
    assert.equal(fromIsoDate(shown.start).weekday, 1, 'starts on a Monday')
    assert.equal(fromIsoDate(shown.end).weekday, 7, 'ends on a Sunday')
    assert.equal(shown.days.length % 7, 0)
    assert.isTrue(shown.start <= `${month}-01`)
    assert.isTrue(shown.end >= fromIsoDate(`${month}-01`).endOf('month').toISODate()!)
    const tenth = shown.days.find((day) => day.date === `${month}-10`)
    assert.deepEqual(
      tenth?.items.map((item) => item.title),
      ['Contrôle technique']
    )

    const fallback = await agendaAt(browser, '?vue=mois&mois=2026-13')
    assert.equal(fallback.month, today().toFormat('yyyy-MM'))
  })
})
