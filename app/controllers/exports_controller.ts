import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import ExportView from '#views/export_view'
import { toIsoDate, today } from '#support/dates'

/**
 * « Vos données » (Profil): the household's data to keep (JSON) and the
 * transactions for a spreadsheet (CSV), downloaded.
 */
@inject()
export default class ExportsController {
  constructor(private view: ExportView) {}

  async json({ auth, response }: HttpContext) {
    const body = await this.view.json(auth.getUserOrFail().id)
    response.header('content-type', 'application/json; charset=utf-8')
    response.header(
      'content-disposition',
      `attachment; filename="paper-export-${toIsoDate(today())}.json"`
    )
    response.header('cache-control', 'no-store')
    return response.send(body)
  }

  async transactions({ response }: HttpContext) {
    const body = await this.view.transactionsCsv()
    response.header('content-type', 'text/csv; charset=utf-8')
    response.header(
      'content-disposition',
      `attachment; filename="paper-transactions-${toIsoDate(today())}.csv"`
    )
    response.header('cache-control', 'no-store')
    return response.send(body)
  }
}
