import { test } from '@japa/runner'
import { guessAisle } from '#domains/lists/aisles'

test.group('Shopping | aisles guessed from the words', () => {
  test('phrases first, then words, else « autre »', ({ assert }) => {
    const cases: Array<[string, string]> = [
      ['Lait', 'cremerie'],
      ['Œufs', 'cremerie'],
      ['Papier toilette', 'hygiene'],
      ['Pommes de terre', 'fruits_legumes'],
      ['Liquide vaisselle', 'entretien'],
      ['Thon en boîte', 'epicerie_salee'],
      ['Croissants', 'boulangerie'],
      ['Café moulu', 'epicerie_sucree'],
      ['Steak haché', 'boucherie'],
      ['Eau gazeuse', 'boissons'],
      ['Machin bizarre', 'autre'],
    ]
    for (const [label, aisle] of cases) assert.equal(guessAisle(label), aisle, label)
  })
})
