import { test } from '@japa/runner'
import { type DateTime } from 'luxon'
import { standing } from '#domains/sante/services/medication_service'
import { fromIsoDate } from '#support/dates'

const day = fromIsoDate('2026-12-01')

function medication(values: {
  stock: number
  unitsPerDay?: number
  alertDays?: number
  renewalsLeft?: number | null
  prescriptionUntil?: string | null
}) {
  return {
    stock: values.stock,
    unitsPerDay: values.unitsPerDay ?? 1,
    alertDays: values.alertDays ?? 7,
    renewalsLeft: values.renewalsLeft ?? null,
    prescriptionUntil: values.prescriptionUntil
      ? fromIsoDate(values.prescriptionUntil)
      : (null as DateTime | null),
  }
}

test.group('Santé | medication standing', () => {
  test('counts the full days the stock covers', ({ assert }) => {
    const result = standing(medication({ stock: 29, unitsPerDay: 2 }), day)
    assert.equal(result.daysLeft, 14)
    assert.equal(result.runOutOn, '2026-12-15')
    assert.equal(result.status, 'ok')
    assert.equal(result.next, 'pharmacy')
  })

  test('warns within the alert days, and when none is left', ({ assert }) => {
    assert.equal(standing(medication({ stock: 7 }), day).status, 'soon')
    assert.equal(standing(medication({ stock: 8 }), day).status, 'ok')
    assert.equal(standing(medication({ stock: 1, unitsPerDay: 2 }), day).status, 'out')
  })

  test('sends to the doctor when the prescription gives no more box', ({ assert }) => {
    assert.equal(standing(medication({ stock: 3, renewalsLeft: 0 }), day).next, 'doctor')
    assert.equal(standing(medication({ stock: 3, renewalsLeft: 1 }), day).next, 'pharmacy')
  })

  test('…or ends before the stock runs out', ({ assert }) => {
    const ending = standing(medication({ stock: 30, prescriptionUntil: '2026-12-05' }), day)
    assert.equal(ending.next, 'doctor')
    assert.isTrue(ending.prescriptionEnding)
    assert.equal(ending.status, 'soon')

    const valid = standing(medication({ stock: 30, prescriptionUntil: '2027-03-01' }), day)
    assert.equal(valid.next, 'pharmacy')
    assert.isFalse(valid.prescriptionEnding)
    assert.equal(valid.status, 'ok')
  })
})
