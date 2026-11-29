/*
|--------------------------------------------------------------------------
| Scheduled jobs (web server only)
|--------------------------------------------------------------------------
|
| Paper runs as a single self-hosted process, so scheduled work lives in
| the web server: subscription debits and recurring incomes are recorded
| at boot and every hour (catching up any missed day) and automatic tasks are reconciled (a bill becoming due
| soon), at boot and then every hour. Both jobs are idempotent.
| `node ace subscriptions:charge` runs the debits by hand. The reminders
| of the daily review and of deadlines (push notifications) are checked
| every 5 minutes; each one is sent once.
|
*/

import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'

const EVERY_HOUR = 60 * 60 * 1000
const EVERY_FIVE_MINUTES = 5 * 60 * 1000

let timer: NodeJS.Timeout | undefined
let reminderTimer: NodeJS.Timeout | undefined
let remindersRunning = false

async function chargeSubscriptions() {
  try {
    const { default: SubscriptionService } =
      await import('#domains/maison/services/subscription_service')
    const subscriptions = await app.container.make(SubscriptionService)
    await subscriptions.chargeDue()
  } catch (error) {
    logger.error({ err: error }, 'subscription debits failed')
  }
}

async function recordIncomes() {
  try {
    const { default: RecurringIncomeService } =
      await import('#domains/budget/services/recurring_income_service')
    const incomes = await app.container.make(RecurringIncomeService)
    await incomes.recordDue()
  } catch (error) {
    logger.error({ err: error }, 'recurring incomes failed')
  }
}

async function syncTasks() {
  try {
    const { default: AutomaticTasks } = await import('#domains/lists/services/automatic_tasks')
    const tasks = await app.container.make(AutomaticTasks)
    await tasks.sync()
  } catch (error) {
    logger.error({ err: error }, 'automatic tasks sync failed')
  }
}

async function refreshNews() {
  try {
    const { default: NewsService } = await import('#domains/news/services/news_service')
    const news = await app.container.make(NewsService)
    await news.refreshAll()
  } catch (error) {
    logger.error({ err: error }, 'news refresh failed')
  }
}

async function sendReviewReminders() {
  try {
    const { default: ReviewReminders } = await import('#domains/routine/services/review_reminders')
    const reminders = await app.container.make(ReviewReminders)
    await reminders.run()
  } catch (error) {
    logger.error({ err: error }, 'review reminders failed')
  }
}

async function sendDeadlineReminders() {
  try {
    const { default: DeadlineReminders } =
      await import('#domains/notifications/services/deadline_reminders')
    const reminders = await app.container.make(DeadlineReminders)
    await reminders.run()
  } catch (error) {
    logger.error({ err: error }, 'deadline reminders failed')
  }
}

async function everyFiveMinutes() {
  if (remindersRunning) return
  remindersRunning = true
  try {
    await sendReviewReminders()
    await sendDeadlineReminders()
  } finally {
    remindersRunning = false
  }
}

async function hourly() {
  await chargeSubscriptions()
  await recordIncomes()
  await syncTasks()
  await refreshNews()
}

await app.ready(async () => {
  await hourly()
  timer = setInterval(hourly, EVERY_HOUR)
  await everyFiveMinutes()
  reminderTimer = setInterval(everyFiveMinutes, EVERY_FIVE_MINUTES)
})

app.terminating(() => {
  clearInterval(timer)
  clearInterval(reminderTimer)
})
