import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import User from '#models/user'
import ShoppingItem from '#domains/lists/models/shopping_item'
import UsualShoppingService from '#domains/lists/services/usual_shopping_service'
import PantryService from '#domains/menu/services/pantry_service'
import { Browser } from '#tests/helpers/browser'

async function signedIn() {
  await User.create({ email: 'usual@paper.local', password: 'secret123' })
  const browser = new Browser()
  await browser.login('usual@paper.local', 'secret123')
  await browser.request(urlFor('lists'))
  return browser
}

function json(browser: Browser, method: 'POST' | 'DELETE', url: string, body?: unknown) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

test.group('Lists | usual groceries and « Préparer les courses »', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('saves usual items once, whatever their case, and removes them', async ({ assert }) => {
    const browser = await signedIn()
    const usual = await app.container.make(UsualShoppingService)

    const response = await json(browser, 'POST', urlFor('usual_shopping.store'), {
      labels: ['Lait', 'pain', ' Café ', 'lait', 'Pain'],
    })
    assert.equal(response.status, 302)
    const saved = await usual.list()
    assert.deepEqual(
      saved.map((item) => item.label),
      ['Café', 'Lait', 'pain']
    )

    const [cafe] = saved
    await json(browser, 'DELETE', urlFor('usual_shopping.destroy', { id: cafe.id }))
    const left = await usual.list()
    assert.deepEqual(
      left.map((item) => item.label),
      ['Lait', 'pain']
    )
  })

  test('shows what is already on the list or in stock, and adds the picked items once', async ({
    assert,
  }) => {
    const browser = await signedIn()
    const usual = await app.container.make(UsualShoppingService)
    const pantry = await app.container.make(PantryService)
    await usual.add(['Lait', 'Pain', 'Café', 'Œufs'])
    await ShoppingItem.create({ label: 'pain' })
    await pantry.add({ name: 'Café', location: 'cupboard' })

    const page = await browser.page(urlFor('shopping.prepare'))
    assert.equal(page.component, 'lists/prepare')
    const items = page.props.items as Array<{
      id: number
      label: string
      onList: boolean
      inStock: boolean
    }>
    assert.deepEqual(
      items.map(({ label, onList, inStock }) => ({ label, onList, inStock })),
      [
        { label: 'Café', onList: false, inStock: true },
        { label: 'Lait', onList: false, inStock: false },
        { label: 'Œufs', onList: false, inStock: false },
        { label: 'Pain', onList: true, inStock: false },
      ]
    )

    const ids = items.filter((item) => item.label !== 'Café').map((item) => item.id)
    const response = await json(browser, 'POST', urlFor('shopping.prepare.store'), { ids })
    assert.equal(response.status, 302)
    assert.equal(response.headers.get('location'), urlFor('lists'))

    const list = await ShoppingItem.query().orderBy('id')
    assert.deepEqual(
      list.map((item) => [item.label, item.reason]),
      [
        ['pain', null],
        ['Lait', 'Courses habituelles'],
        ['Œufs', 'Courses habituelles'],
      ]
    )

    await json(browser, 'POST', urlFor('shopping.prepare.store'), { ids })
    assert.lengthOf(await ShoppingItem.all(), 3, 'picking again adds nothing twice')
  })

  test('an item bought (checked) can be needed again', async ({ assert }) => {
    const usual = await app.container.make(UsualShoppingService)
    await usual.add(['Lait'])
    const [lait] = await usual.list()
    assert.equal(await usual.prepare([lait.id]), 1)
    const item = await ShoppingItem.findByOrFail('label', 'Lait')
    item.checkedAt = item.createdAt
    await item.save()
    assert.equal(await usual.prepare([lait.id]), 1)
  })
})
