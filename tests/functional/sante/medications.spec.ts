import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import User from '#models/user'
import DeadlineReminders from '#domains/notifications/services/deadline_reminders'
import ExportView from '#views/export_view'
import { today, toIsoDate } from '#support/dates'
import { Browser } from '#tests/helpers/browser'
import type { HabitRow } from '#shared/types/routine'
import type { MedicationRow } from '#shared/types/sante'

function send(browser: Browser, method: string, url: string, body: unknown = {}) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: JSON.stringify(body),
  })
}

async function signIn(email: string) {
  const user = await User.create({ email, password: 'secret123' })
  const browser = new Browser()
  await browser.login(email, 'secret123')
  await browser.request(urlFor('medications.index'))
  return { user, browser }
}

async function medicationsOf(browser: Browser) {
  const page = await browser.page(urlFor('medications.index'))
  return page.props.medications as MedicationRow[]
}

const base = {
  unitsPerDay: 1,
  boxSize: 30,
  alertDays: 7,
  renewalsLeft: 1,
  prescriptionUntil: null,
}

test.group('Santé | medications', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('a habit takes the pills: the stock follows its checks', async ({ assert }) => {
    const { browser } = await signIn('sante@paper.local')
    const created = await send(browser, 'POST', urlFor('medications.store'), {
      ...base,
      name: 'Lévothyrox',
      newHabit: true,
      stock: 8,
    })
    assert.equal(created.status, 302)

    const [medication] = await medicationsOf(browser)
    assert.equal(medication.habitName, 'Prendre Lévothyrox')
    assert.equal(medication.daysLeft, 8)
    assert.equal(medication.status, 'ok')

    const day = toIsoDate(today())
    await send(browser, 'POST', urlFor('reviews.habit', { day, id: medication.habitId! }))
    await send(browser, 'POST', urlFor('reviews.habit', { day, id: medication.habitId! }))
    await send(browser, 'POST', urlFor('reviews.habit', { day, id: medication.habitId! }))
    const [taken] = await medicationsOf(browser)
    assert.equal(taken.stock, 7, 'checked, unchecked, checked: one day taken')
    assert.equal(taken.status, 'soon')
    assert.equal(taken.next, 'pharmacy')

    const todayPage = await browser.page(urlFor('today'))
    const habit = (todayPage.props.habits as HabitRow[]).find((row) => row.id === taken.habitId)
    assert.deepEqual(habit?.medication, {
      id: taken.id,
      name: 'Lévothyrox',
      daysLeft: 7,
      status: 'soon',
    })
    const alerts = todayPage.props.medications as MedicationRow[]
    assert.deepEqual(
      alerts.map((row) => row.name),
      ['Lévothyrox']
    )

    await send(browser, 'POST', urlFor('medications.restock', { id: taken.id }))
    const [restocked] = await medicationsOf(browser)
    assert.equal(restocked.stock, 37)
    assert.equal(restocked.renewalsLeft, 0)
    assert.equal(restocked.next, 'doctor', 'no box left on the prescription')

    const refused = await send(browser, 'POST', urlFor('medications.restock', { id: taken.id }))
    assert.notEqual(refused.status, 200)
    const [still] = await medicationsOf(browser)
    assert.equal(still.stock, 37)

    const until = toIsoDate(today().plus({ months: 6 }))
    await send(browser, 'PUT', urlFor('medications.prescription', { id: taken.id }), {
      renewalsLeft: 5,
      prescriptionUntil: until,
    })
    const [renewed] = await medicationsOf(browser)
    assert.equal(renewed.renewalsLeft, 5)
    assert.equal(renewed.prescriptionUntil, until)
    assert.equal(renewed.next, 'pharmacy')
  })

  test('private: another person sees nor touches them', async ({ assert }) => {
    const { browser: mine } = await signIn('moi@paper.local')
    await send(mine, 'POST', urlFor('medications.store'), {
      ...base,
      name: 'Pilule',
      newHabit: false,
      habitId: null,
      stock: 21,
    })
    const [medication] = await medicationsOf(mine)
    assert.isNull(medication.habitId)

    const { user: other, browser: theirs } = await signIn('autre@paper.local')
    assert.lengthOf(await medicationsOf(theirs), 0)
    const restock = await send(theirs, 'POST', urlFor('medications.restock', { id: medication.id }))
    assert.notEqual(restock.status, 302)
    const removed = await send(
      theirs,
      'DELETE',
      urlFor('medications.destroy', { id: medication.id })
    )
    assert.notEqual(removed.status, 302)
    assert.lengthOf(await medicationsOf(mine), 1)

    const exporter = await app.container.make(ExportView)
    const exported = JSON.parse(await exporter.json(other.id))
    assert.lengthOf(exported.tables.medications, 0)
  })

  test('a habit of someone else cannot be linked', async ({ assert }) => {
    const { browser: mine } = await signIn('lien@paper.local')
    await send(mine, 'POST', urlFor('medications.store'), {
      ...base,
      name: 'Vitamine D',
      newHabit: true,
      stock: 10,
    })
    const [medication] = await medicationsOf(mine)

    const { browser: theirs } = await signIn('lien2@paper.local')
    const linked = await send(theirs, 'POST', urlFor('medications.store'), {
      ...base,
      name: 'Autre',
      habitId: medication.habitId,
      stock: 10,
    })
    assert.notEqual(linked.status, 302)
    assert.lengthOf(await medicationsOf(theirs), 0)
  })

  test('reminded to its person: running out, and the prescription end', async ({ assert }) => {
    const { user, browser } = await signIn('rappel@paper.local')
    const until = toIsoDate(today().plus({ days: 2 }))
    await send(browser, 'POST', urlFor('medications.store'), {
      ...base,
      name: 'Ventoline',
      habitId: null,
      stock: 4,
      renewalsLeft: null,
      prescriptionUntil: until,
    })
    const reminders = await app.container.make(DeadlineReminders)
    const deadlines = await reminders.personal(user.id, today())
    assert.deepEqual(
      deadlines.map((deadline) => [deadline.title, deadline.date, deadline.detail]),
      [
        [
          'Plus de Ventoline',
          toIsoDate(today().plus({ days: 4 })),
          'prendre rendez-vous chez le médecin pour l’ordonnance',
        ],
        [
          'Ordonnance Ventoline',
          until,
          `valable jusqu’au ${today().plus({ days: 2 }).toFormat('dd/MM/yyyy')}`,
        ],
      ]
    )
    const household = await reminders.deadlines(today())
    assert.isFalse(household.some((deadline) => deadline.key.startsWith('medication:')))
  })
})
