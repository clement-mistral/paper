import { test } from '@japa/runner'
import { calendar, escapeText, fold } from '#support/ical'

const NOW = new Date('2026-11-29T10:00:00Z')

test.group('iCalendar', () => {
  test('escapes text values', ({ assert }) => {
    assert.equal(
      escapeText('Facture EDF, 84 €; payée\\ici\nOK'),
      'Facture EDF\\, 84 €\\; payée\\\\ici\\nOK'
    )
  })

  test('folds at 75 octets, never inside a character', ({ assert }) => {
    const line = `SUMMARY:${'é'.repeat(80)}`
    const folded = fold(line)
    const parts = folded.split('\r\n')
    assert.isAbove(parts.length, 1)
    for (const [index, part] of parts.entries()) {
      assert.isAtMost(new TextEncoder().encode(part).length, 75)
      if (index > 0) assert.isTrue(part.startsWith(' '))
    }
    assert.equal(parts.map((part, index) => (index > 0 ? part.slice(1) : part)).join(''), line)
    assert.notInclude(folded, '�')
  })

  test('all-day and timed events, in the household time zone', ({ assert }) => {
    const ics = calendar(
      'Paper',
      [
        { uid: 'bill:4', title: 'Facture EDF', date: '2026-12-31', time: null },
        { uid: 'task:7', title: 'Rendez-vous', date: '2026-12-05', time: '23:30', minutes: 60 },
      ],
      NOW
    )
    assert.isTrue(ics.endsWith('\r\n'))
    assert.notMatch(ics, /[^\r]\n/, 'every line ends with CRLF')
    assert.include(ics, 'BEGIN:VTIMEZONE\r\nTZID:Europe/Paris')
    assert.include(ics, 'UID:bill:4@paper')
    assert.include(ics, 'DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101')
    assert.include(
      ics,
      'DTSTART;TZID=Europe/Paris:20261205T233000\r\nDTEND;TZID=Europe/Paris:20261206T003000'
    )
    assert.include(ics, 'DTSTAMP:20261129T100000Z')
  })
})
