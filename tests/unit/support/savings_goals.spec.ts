import { test } from '@japa/runner'
import { monthsUntil, standing } from '#domains/budget/services/savings_goal_service'
import { fromIsoDate } from '#support/dates'

const NOV = fromIsoDate('2026-11-30')

test.group('Savings goals | standing', () => {
  test('months left, this one included', ({ assert }) => {
    assert.equal(monthsUntil('2027-07', NOV), 9)
    assert.equal(monthsUntil('2026-11', NOV), 1)
    assert.equal(monthsUntil('2026-10', NOV), 0)
  })

  test('effort per month, rounded up to the euro; reached; late', ({ assert }) => {
    assert.deepInclude(standing(200_000, 50_000, '2027-07', NOV), {
      leftCents: 150_000,
      monthlyCents: 16_700,
      monthsLeft: 9,
      reached: false,
      late: false,
    })
    assert.deepInclude(standing(200_000, 210_000, '2027-07', NOV), {
      leftCents: 0,
      reached: true,
      monthlyCents: null,
    })
    assert.deepInclude(standing(200_000, 10_000, '2026-09', NOV), {
      late: true,
      monthlyCents: null,
    })
    assert.deepInclude(standing(200_000, 10_000, null, NOV), {
      monthsLeft: null,
      monthlyCents: null,
    })
  })
})
