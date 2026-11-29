import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import AgendaView from '#views/agenda_view'
import { agendaValidator } from '#validators/agenda'

@inject()
export default class AgendaController {
  constructor(private agenda: AgendaView) {}

  /**
   * 14 days (`?du=`) or a month (`?vue=mois&mois=`); a wrong parameter
   * shows today rather than an error.
   */
  async index({ inertia, request }: HttpContext) {
    const [error, query] = await agendaValidator.tryValidate(request.qs())
    const { du, vue, mois } = error ? {} : query
    const agenda = vue === 'mois' ? await this.agenda.month(mois) : await this.agenda.agenda(du)
    return inertia.render('agenda', { agenda })
  }
}
