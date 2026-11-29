import { randomBytes } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import { urlFor } from '@adonisjs/core/services/url_builder'
import env from '#start/env'
import type { CalendarFeedPanel } from '#shared/types/calendar'

/** A read is noted at most this often (a calendar polls every hour or so). */
const NOTE_READ_EVERY_MS = 10 * 60 * 1000

/**
 * The calendar subscription of each person: a secret link (`/calendrier/
 * <token>.ics`) that a calendar app reads without signing in. The token is
 * kept as is, to show the link again; it only gives the agenda to read.
 */
export default class CalendarFeedService {
  private newToken(): string {
    return randomBytes(24).toString('base64url')
  }

  /** The link of a token, absolute (calendar apps need the full address). */
  linkOf(token: string): string {
    return new URL(urlFor('calendar.feed', { file: `${token}.ics` }), env.get('APP_URL')).toString()
  }

  async panel(userId: number): Promise<CalendarFeedPanel> {
    const feed = await db.from('calendar_feeds').where('user_id', userId).first()
    if (!feed) return { link: null, lastReadAt: null }
    return {
      link: this.linkOf(feed.token),
      lastReadAt: feed.last_read_at ? new Date(feed.last_read_at).toISOString() : null,
    }
  }

  /**
   * Creates the link, or replaces it: the previous one stops working.
   */
  async renew(userId: number): Promise<string> {
    const token = this.newToken()
    await db.rawQuery(
      `insert into calendar_feeds (user_id, token, created_at, updated_at)
       values (?, ?, now(), now())
       on conflict (user_id) do update set token = excluded.token, last_read_at = null, updated_at = now()`,
      [userId, token]
    )
    return token
  }

  async disable(userId: number) {
    await db.from('calendar_feeds').where('user_id', userId).delete()
  }

  /**
   * The person whose link this is, or null; notes that it was read.
   */
  async read(token: string): Promise<number | null> {
    const feed = await db.from('calendar_feeds').where('token', token).first()
    if (!feed) return null
    const last = feed.last_read_at ? new Date(feed.last_read_at).getTime() : 0
    if (Date.now() - last > NOTE_READ_EVERY_MS) {
      await db
        .from('calendar_feeds')
        .where('id', feed.id)
        .update({ last_read_at: new Date(), updated_at: new Date() })
    }
    return Number(feed.user_id)
  }
}
