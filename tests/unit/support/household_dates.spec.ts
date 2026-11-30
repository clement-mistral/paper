import { test } from '@japa/runner'
import { dayIn, nextOccurrence } from '#domains/maison/services/household_date_service'
import { fromIsoDate } from '#support/dates'

test.group('Household dates | every year', () => {
  test('29 February falls on the 28th in a common year', ({ assert }) => {
    assert.equal(dayIn(2027, 2, 29).toISODate(), '2027-02-28')
    assert.equal(dayIn(2028, 2, 29).toISODate(), '2028-02-29')
  })

  test('the next time: today included, else next year', ({ assert }) => {
    assert.equal(nextOccurrence(12, 1, fromIsoDate('2026-11-30')).toISODate(), '2026-12-01')
    assert.equal(nextOccurrence(11, 30, fromIsoDate('2026-11-30')).toISODate(), '2026-11-30')
    assert.equal(nextOccurrence(3, 12, fromIsoDate('2026-11-30')).toISODate(), '2027-03-12')
  })
})
