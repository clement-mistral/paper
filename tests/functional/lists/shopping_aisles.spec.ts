import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import User from '#models/user'
import ShoppingItem from '#domains/lists/models/shopping_item'
import { Browser } from '#tests/helpers/browser'
import type { ShoppingAisle, ShoppingItemRow } from '#shared/types/lists'

function send(browser: Browser, method: string, url: string, body: unknown = {}) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: JSON.stringify(body),
  })
}

async function listsOf(browser: Browser) {
  const page = await browser.page(urlFor('lists'))
  return {
    shopping: page.props.shopping as ShoppingItemRow[],
    order: page.props.aisleOrder as ShoppingAisle[],
  }
}

test.group('Lists | shopping by aisle', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('guessed, corrected once for the label, in the shop’s order', async ({ assert }) => {
    await User.create({ email: 'aisles@paper.local', password: 'secret123' })
    const browser = new Browser()
    await browser.login('aisles@paper.local', 'secret123')
    await browser.request(urlFor('lists'))
    const kombucha = await ShoppingItem.create({ label: 'Kombucha' })
    await ShoppingItem.create({ label: 'Lait' })

    let { shopping, order } = await listsOf(browser)
    const aisleOf = (label: string) => shopping.find((item) => item.label === label)?.aisle
    assert.equal(aisleOf('Kombucha'), 'autre')
    assert.equal(aisleOf('Lait'), 'cremerie')
    assert.equal(order[0], 'fruits_legumes')

    await send(browser, 'PATCH', urlFor('shopping.aisle', { id: kombucha.id }), {
      aisle: 'boissons',
    })
    await ShoppingItem.create({ label: 'kombucha' })
    ;({ shopping } = await listsOf(browser))
    assert.deepEqual(
      shopping.filter((item) => item.label.toLowerCase() === 'kombucha').map((item) => item.aisle),
      ['boissons', 'boissons'],
      'remembered for the label, whatever its case'
    )

    const refused = await send(browser, 'PATCH', urlFor('shopping.aisle', { id: kombucha.id }), {
      aisle: 'rayon-imaginaire',
    })
    assert.notEqual(refused.status, 200)

    await send(browser, 'PUT', urlFor('shopping.aisles.order'), {
      order: ['cremerie', 'boissons', 'fruits_legumes'],
    })
    ;({ order } = await listsOf(browser))
    assert.deepEqual(order.slice(0, 3), ['cremerie', 'boissons', 'fruits_legumes'])
    assert.lengthOf(order, 11, 'the other aisles follow in their usual order')
  })
})
