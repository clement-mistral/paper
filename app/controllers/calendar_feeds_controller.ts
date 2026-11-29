import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import CalendarFeedService from '#services/calendar_feed_service'
import CalendarFeedView from '#views/calendar_feed_view'

/**
 * The calendar subscription: the feed itself (read by calendar apps, with
 * the secret link instead of a session), and its link in the Profile.
 */
@inject()
export default class CalendarFeedsController {
  constructor(
    private feeds: CalendarFeedService,
    private view: CalendarFeedView
  ) {}

  async show({ params, response }: HttpContext) {
    const token = String(params.file).replace(/\.ics$/, '')
    const userId = await this.feeds.read(token)
    if (userId === null) return response.notFound('Calendrier introuvable')
    response.header('content-type', 'text/calendar; charset=utf-8')
    response.header('content-disposition', 'inline; filename="paper.ics"')
    response.header('cache-control', 'private, max-age=900')
    response.header('x-robots-tag', 'noindex')
    return response.send(await this.view.ics())
  }

  async store({ auth, response, session }: HttpContext) {
    await this.feeds.renew(auth.getUserOrFail().id)
    session.flash('success', 'Nouveau lien de calendrier : l’ancien ne fonctionne plus')
    return response.redirect().back()
  }

  async destroy({ auth, response, session }: HttpContext) {
    await this.feeds.disable(auth.getUserOrFail().id)
    session.flash('success', 'Abonnement au calendrier désactivé')
    return response.redirect().back()
  }
}
