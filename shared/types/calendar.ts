/**
 * The calendar subscription, in the Profile: the link when there is one
 * and when a calendar app last read it.
 */
export type CalendarFeedPanel = {
  link: string | null
  lastReadAt: string | null
}
