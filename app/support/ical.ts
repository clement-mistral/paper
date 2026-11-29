import { DateTime } from 'luxon'
import { HOME_ZONE } from '#support/dates'

/**
 * iCalendar (RFC 5545), written by hand: just what a read-only feed
 * needs. Lines end with CRLF and are folded at 75 octets; text is
 * escaped. Times are local to the household (Europe/Paris, with its
 * VTIMEZONE so that every calendar app places them right).
 */

export type CalendarEvent = {
  /** Stable across reads, unique in the feed (`task:12`…). */
  uid: string
  title: string
  description?: string | null
  url?: string | null
  categories?: string[]
  /** `YYYY-MM-DD`. */
  date: string
  /** `HH:MM`, local; null for an all-day event. */
  time: string | null
  /** For a timed event; one hour by default. */
  minutes?: number
}

const PARIS_TIMEZONE = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/Paris',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
]

/** Backslash, semicolon, comma and new lines escaped (TEXT values). */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

/**
 * Splits a content line into lines of at most 75 octets, the next ones
 * starting with a space; never inside a UTF-8 character.
 */
export function fold(line: string): string {
  const encoder = new TextEncoder()
  const parts: string[] = []
  let current = ''
  let size = 0
  for (const char of line) {
    const bytes = encoder.encode(char).length
    const limit = parts.length === 0 ? 75 : 74
    if (size + bytes > limit) {
      parts.push(current)
      current = ''
      size = 0
    }
    current += char
    size += bytes
  }
  parts.push(current)
  return parts.join('\r\n ')
}

function compactDate(date: string): string {
  return date.replace(/-/g, '')
}

function localStamp(value: DateTime): string {
  return value.toFormat("yyyyMMdd'T'HHmmss")
}

function eventLines(event: CalendarEvent, stamp: string): string[] {
  const lines = ['BEGIN:VEVENT', `UID:${escapeText(event.uid)}@paper`, `DTSTAMP:${stamp}`]
  if (event.time === null) {
    const next = DateTime.fromISO(event.date, { zone: HOME_ZONE }).plus({ days: 1 })
    lines.push(`DTSTART;VALUE=DATE:${compactDate(event.date)}`)
    lines.push(`DTEND;VALUE=DATE:${next.toFormat('yyyyMMdd')}`)
    lines.push('TRANSP:TRANSPARENT')
  } else {
    const start = DateTime.fromISO(`${event.date}T${event.time}`, { zone: HOME_ZONE })
    const end = start.plus({ minutes: event.minutes ?? 60 })
    lines.push(`DTSTART;TZID=${HOME_ZONE}:${localStamp(start)}`)
    lines.push(`DTEND;TZID=${HOME_ZONE}:${localStamp(end)}`)
  }
  lines.push(`SUMMARY:${escapeText(event.title)}`)
  if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`)
  if (event.url) lines.push(`URL:${event.url}`)
  if (event.categories?.length) {
    lines.push(`CATEGORIES:${event.categories.map(escapeText).join(',')}`)
  }
  lines.push('END:VEVENT')
  return lines
}

/**
 * A whole calendar, ready to send (`text/calendar`).
 */
export function calendar(name: string, events: CalendarEvent[], now: Date = new Date()): string {
  const stamp = DateTime.fromJSDate(now).toUTC().toFormat("yyyyMMdd'T'HHmmss'Z'")
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Paper//Agenda du foyer//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(name)}`,
    `X-WR-TIMEZONE:${HOME_ZONE}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
    ...PARIS_TIMEZONE,
    ...events.flatMap((event) => eventLines(event, stamp)),
    'END:VCALENDAR',
  ]
  return `${lines.map(fold).join('\r\n')}\r\n`
}
