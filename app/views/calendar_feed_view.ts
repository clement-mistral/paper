import { inject } from '@adonisjs/core'
import env from '#start/env'
import AgendaView from '#views/agenda_view'
import { calendar, type CalendarEvent } from '#support/ical'
import { today } from '#support/dates'
import type { AgendaItem } from '#shared/types/agenda'
import type { Domain } from '#shared/types/domain'

/** What the feed holds: a month back, a year ahead. */
const DAYS_BACK = 30
const DAYS_AHEAD = 365

const DOMAIN_LABELS: Record<Domain, string> = {
  budget: 'Budget',
  maison: 'Maison',
  auto: 'Auto',
  menu: 'Menu',
  sante: 'Santé',
}

/**
 * Read model of the calendar subscription: the Agenda (bills, debits,
 * maintenances, tasks, meals, incomes, investments) as iCalendar. Done
 * tasks are left out. Read only.
 */
@inject()
export default class CalendarFeedView {
  constructor(private agenda: AgendaView) {}

  async ics(now: Date = new Date()): Promise<string> {
    const start = today().minus({ days: DAYS_BACK })
    const items = await this.agenda.items(start, today().plus({ days: DAYS_AHEAD }))
    const events = items
      .filter((item) => !(item.kind === 'task' && item.done))
      .map((item) => this.event(item))
    return calendar('Paper', events, now)
  }

  private event(item: AgendaItem): CalendarEvent {
    const domain = DOMAIN_LABELS[item.domain]
    return {
      uid: item.key,
      title: item.title,
      description: [item.detail, domain].filter(Boolean).join(' · '),
      url: new URL(item.href, env.get('APP_URL')).toString(),
      categories: [domain],
      date: item.date,
      time: item.time,
      minutes: 60,
    }
  }
}
