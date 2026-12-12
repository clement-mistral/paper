import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { urlFor } from '@adonisjs/core/services/url_builder'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import VehicleService from '#domains/auto/services/vehicle_service'
import { Browser } from '#tests/helpers/browser'
import type { DocumentRow } from '#shared/types/documents'

async function member(email: string, fullName: string) {
  const user = await User.create({ email, fullName, password: 'secret123' })
  const browser = new Browser()
  await browser.login(email, 'secret123')
  await browser.request(urlFor('fiches.index'))
  return { user, browser }
}

function send(browser: Browser, method: string, url: string, body: unknown = {}) {
  return browser.request(url, {
    method,
    headers: { 'content-type': 'application/json', 'accept': 'text/html' },
    body: JSON.stringify(body),
  })
}

const PROTON = 'https://drive.proton.me/urls/ABC123#key'

test.group('Documents | links to Proton Drive on projects and fiches', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('a fiche lists its documents, edited and removed; gone with the fiche', async ({
    assert,
  }) => {
    const { browser } = await member('doc@paper.local', 'Camille Durand')
    const vehicles = await app.container.make(VehicleService)
    const clio = await vehicles.create({ name: 'Clio', fuel: 'sp95' })

    const created = await send(browser, 'POST', urlFor('documents.store'), {
      attachableType: 'vehicle',
      attachableId: clio.id,
      url: PROTON,
      title: 'Carte grise',
      kind: 'other',
    })
    assert.equal(created.status, 302)
    await send(browser, 'POST', urlFor('documents.store'), {
      attachableType: 'vehicle',
      attachableId: clio.id,
      url: 'https://www.renault.fr/notice-clio.pdf',
      kind: 'manual',
    })

    let page = await browser.page(urlFor('vehicles.show', { id: clio.id }))
    let documents = page.props.documents as DocumentRow[]
    assert.deepEqual(
      documents.map((document) => [
        document.title,
        document.kind,
        document.proton,
        document.addedBy,
      ]),
      [
        [null, 'manual', false, 'Camille'],
        ['Carte grise', 'other', true, 'Camille'],
      ]
    )

    await send(browser, 'PATCH', urlFor('documents.update', { id: documents[0].id }), {
      title: 'Notice Clio',
      kind: 'manual',
    })
    await send(browser, 'DELETE', urlFor('documents.destroy', { id: documents[1].id }))
    page = await browser.page(urlFor('vehicles.show', { id: clio.id }))
    documents = page.props.documents as DocumentRow[]
    assert.deepEqual(
      documents.map((document) => document.title),
      ['Notice Clio']
    )

    const missing = await send(browser, 'POST', urlFor('documents.store'), {
      attachableType: 'vehicle',
      attachableId: 999_999,
      url: PROTON,
      kind: 'other',
    })
    assert.equal(missing.status, 404)

    await db.from('vehicles').where('id', clio.id).delete()
    const left = await db.from('documents').where('attachable_type', 'vehicle').count('* as n')
    assert.equal(Number(left[0].n), 0, 'deleted with its fiche')
  })
})
