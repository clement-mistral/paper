import { inject } from '@adonisjs/core'
import { type DateTime } from 'luxon'
import { urlFor } from '@adonisjs/core/services/url_builder'
import BillService from '#domains/maison/services/bill_service'
import MaintenanceService from '#domains/auto/services/maintenance_service'
import EquipmentMaintenanceService from '#domains/maison/services/equipment_maintenance_service'
import InvestmentCalendarService from '#domains/budget/services/investment_calendar_service'
import RecurringIncomeService from '#domains/budget/services/recurring_income_service'
import HouseholdDateService from '#domains/maison/services/household_date_service'
import SubscriptionService from '#domains/maison/services/subscription_service'
import MealPlanService from '#domains/menu/services/meal_plan_service'
import ShoppingService from '#domains/lists/services/shopping_service'
import TaskService from '#domains/lists/services/task_service'
import { fromIsoDate, toIsoDate, today } from '#support/dates'
import { formatAmount, formatKm } from '#support/format'
import type { DueMaintenance } from '#shared/types/auto'
import { householdDateKindLabels } from '#shared/types/maison'
import type { DueEquipmentMaintenance } from '#shared/types/maison'
import type { AgendaItem, AgendaOverview, TodayOverview } from '#shared/types/agenda'
import type { TaskRow } from '#shared/types/lists'
import type { MealPlanRow } from '#shared/types/menu'

const SLOT_LABELS = { lunch: 'Midi', dinner: 'Soir' } as const

/** How far the Agenda goes, back or forth. */
const RANGE_YEARS = 5

/** A valid day within reach, else null. */
function within(day: DateTime | null): DateTime | null {
  if (!day?.isValid) return null
  const now = today()
  if (day < now.minus({ years: RANGE_YEARS }) || day > now.plus({ years: RANGE_YEARS })) return null
  return day.startOf('day')
}
const SLOT_TIMES = { lunch: '12:00', dinner: '19:30' } as const

/**
 * Read model of « Aujourd'hui » and « Agenda »: everything with a date,
 * whatever its domain. Read only.
 */
@inject()
export default class AgendaView {
  constructor(
    private tasks: TaskService,
    private meals: MealPlanService,
    private bills: BillService,
    private subscriptions: SubscriptionService,
    private shopping: ShoppingService,
    private maintenances: MaintenanceService,
    private equipmentMaintenances: EquipmentMaintenanceService,
    private investments: InvestmentCalendarService,
    private incomes: RecurringIncomeService,
    private householdDates: HouseholdDateService
  ) {}

  /**
   * Every dated item between two days (included), sorted by date then
   * time. Overdue open tasks and bills are not included here.
   */
  async items(start: DateTime, end: DateTime): Promise<AgendaItem[]> {
    const from = toIsoDate(start)
    const to = toIsoDate(end)
    const [
      tasks,
      meals,
      bills,
      debits,
      maintenances,
      equipmentMaintenances,
      contributions,
      milestones,
      incomes,
      dates,
    ] = await Promise.all([
      this.tasks.between(from, to),
      this.meals.between(from, to),
      this.billsWithoutTask(),
      this.subscriptions.occurrences(start, end),
      this.maintenances.planned(),
      this.equipmentMaintenances.planned(),
      this.investments.occurrences(from, to),
      this.investments.milestones(from, to),
      this.incomes.occurrences(start, end),
      this.householdDates.occurrences(start, end),
    ])

    const items: AgendaItem[] = [
      ...tasks.map((task) => this.task(task)),
      ...meals.map((meal) => this.meal(meal)),
      ...bills
        .filter((bill) => bill.dueOn >= from && bill.dueOn <= to)
        .map((bill) => ({
          key: `bill:${bill.id}`,
          kind: 'bill' as const,
          domain: 'maison' as const,
          title: `Facture ${bill.provider}`,
          detail: `${formatAmount(bill.amountCents)} à payer`,
          date: bill.dueOn,
          time: null,
          href: urlFor('bills.show', { id: bill.id }),
          taskId: null,
          done: false,
        })),
      ...debits.map(({ subscription, date }) => ({
        key: `subscription:${subscription.id}:${toIsoDate(date)}`,
        kind: 'subscription' as const,
        domain: 'maison' as const,
        title: `Prélèvement ${subscription.name}`,
        detail: formatAmount(subscription.priceCents),
        date: toIsoDate(date),
        time: null,
        href: urlFor('subscriptions.show', { id: subscription.id }),
        taskId: null,
        done: false,
      })),
      ...maintenances
        .filter(
          (maintenance) => maintenance.dueOn && maintenance.dueOn >= from && maintenance.dueOn <= to
        )
        .map((maintenance) => this.maintenance(maintenance, maintenance.dueOn!)),
      ...equipmentMaintenances
        .filter(
          (maintenance) => maintenance.dueOn && maintenance.dueOn >= from && maintenance.dueOn <= to
        )
        .map((maintenance) => this.equipmentMaintenance(maintenance)),
      ...contributions.map(({ plan, date }) => ({
        key: `investment_plan:${plan.id}:${date}`,
        kind: 'investment_plan' as const,
        domain: 'budget' as const,
        title: `Versement ${plan.accountName}`,
        detail: [formatAmount(plan.amountCents), plan.holdingName].filter(Boolean).join(' · '),
        date,
        time: null,
        href: plan.holdingId
          ? urlFor('portfolios.holdings.show', { id: plan.holdingId })
          : urlFor('portfolios.show', { id: plan.accountId }),
        taskId: null,
        done: false,
      })),
      ...milestones.map((milestone) => ({
        key: `milestone:${milestone.accountId}`,
        kind: 'milestone' as const,
        domain: 'budget' as const,
        title: milestone.title,
        detail: milestone.detail,
        date: milestone.date,
        time: null,
        href: urlFor('portfolios.show', { id: milestone.accountId }),
        taskId: null,
        done: false,
      })),
      ...incomes.map(({ income, date }) => ({
        key: `income:${income.id}:${date}`,
        kind: 'income' as const,
        domain: 'budget' as const,
        title: income.label,
        detail: `+${formatAmount(income.amountCents)} attendus`,
        date,
        time: null,
        href: `${urlFor('money')}?vue=revenus`,
        taskId: null,
        done: false,
      })),
      ...dates.map(({ date, on }) => ({
        key: `date:${date.id}:${on}`,
        kind: 'date' as const,
        domain: 'maison' as const,
        title: date.years ? `${date.label} · ${date.years} ans` : date.label,
        detail: householdDateKindLabels[date.kind],
        date: on,
        time: null,
        href: `${urlFor('household_dates.index')}#date-${date.id}`,
        taskId: null,
        done: false,
      })),
    ]

    return items.sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.time ?? '99:99').localeCompare(b.time ?? '99:99') ||
        a.title.localeCompare(b.title)
    )
  }

  async today(): Promise<TodayOverview> {
    const day = today()
    const yesterday = toIsoDate(day.minus({ days: 1 }))
    const [
      items,
      overdueTasks,
      bills,
      undated,
      shoppingCount,
      maintenances,
      equipmentMaintenances,
    ] = await Promise.all([
      this.items(day, day.plus({ days: 1 })),
      this.tasks.dueUntil(yesterday),
      this.billsWithoutTask(),
      this.tasks.undated(),
      this.shopping.pendingCount(),
      this.maintenances.planned(),
      this.equipmentMaintenances.planned(),
    ])

    const overdue: AgendaItem[] = [
      ...overdueTasks.map((task) => this.task(task)),
      ...bills
        .filter((bill) => bill.status === 'overdue')
        .map((bill) => ({
          key: `bill:${bill.id}`,
          kind: 'bill' as const,
          domain: 'maison' as const,
          title: `Facture ${bill.provider}`,
          detail: `${formatAmount(bill.amountCents)} · échéance dépassée`,
          date: bill.dueOn,
          time: null,
          href: urlFor('bills.show', { id: bill.id }),
          taskId: null,
          done: false,
        })),
      /**
       * Overdue by date or by mileage; a mileage has no day, it shows today.
       */
      ...maintenances
        .filter((maintenance) => maintenance.status === 'overdue')
        .map((maintenance) =>
          this.maintenance(maintenance, maintenance.dueOn ?? toIsoDate(day), 'échéance dépassée')
        ),
      ...equipmentMaintenances
        .filter((maintenance) => maintenance.status === 'overdue')
        .map((maintenance) => this.equipmentMaintenance(maintenance, 'échéance dépassée')),
    ]

    return {
      overdue,
      today: items.filter((item) => item.date === toIsoDate(day)),
      tomorrow: items.filter((item) => item.date === toIsoDate(day.plus({ days: 1 }))),
      someday: undated.map((task) => this.task(task)),
      shoppingCount,
    }
  }

  /**
   * `days` days from `from` (today by default, or when `from` is not a
   * date within five years of today).
   */
  async agenda(from?: string, days = 14): Promise<AgendaOverview> {
    const start = within(from ? fromIsoDate(from) : null) ?? today()
    return this.window('days', start, start.plus({ days: days - 1 }), null)
  }

  /**
   * The weeks covering a month (`YYYY-MM`, this month by default), Monday
   * to Sunday, so that it lays out as a calendar.
   */
  async month(month?: string): Promise<AgendaOverview> {
    const first = (within(month ? fromIsoDate(`${month}-01`) : null) ?? today()).startOf('month')
    const start = first.startOf('week')
    const end = first.endOf('month').endOf('week').startOf('day')
    return this.window('month', start, end, first.toFormat('yyyy-MM'))
  }

  private async window(
    view: AgendaOverview['view'],
    start: DateTime,
    end: DateTime,
    month: string | null
  ): Promise<AgendaOverview> {
    const items = await this.items(start, end)
    const count = Math.round(end.diff(start, 'days').days) + 1
    return {
      view,
      start: toIsoDate(start),
      end: toIsoDate(end),
      today: toIsoDate(today()),
      month,
      days: Array.from({ length: count }, (_, index) => {
        const date = toIsoDate(start.plus({ days: index }))
        return { date, items: items.filter((item) => item.date === date) }
      }),
    }
  }

  /**
   * Unpaid bills, less those whose « Payer la facture… » task is open:
   * the task says it already, with a box to check.
   */
  private async billsWithoutTask() {
    const [bills, withTask] = await Promise.all([
      this.bills.unpaid(),
      this.tasks.openAutomaticSources('bill'),
    ])
    return bills.filter((bill) => !withTask.has(bill.id))
  }

  private task(task: TaskRow): AgendaItem {
    const details = [
      task.itemCount > 0 ? `${task.itemDoneCount}/${task.itemCount}` : null,
      task.recurrence ? 'récurrente' : null,
    ].filter(Boolean)
    return {
      key: `task:${task.id}`,
      kind: 'task',
      domain: task.domain ?? 'maison',
      title: task.title,
      detail: details.length > 0 ? details.join(' · ') : null,
      date: task.dueOn ?? toIsoDate(today()),
      time: task.dueTime,
      href: urlFor('tasks.show', { id: task.id }),
      taskId: task.id,
      done: task.done,
    }
  }

  private maintenance(maintenance: DueMaintenance, date: string, note?: string): AgendaItem {
    const details = [
      maintenance.vehicleName,
      maintenance.dueOdometerKm !== null ? `à ${formatKm(maintenance.dueOdometerKm)}` : null,
      note ?? null,
    ].filter(Boolean)
    return {
      key: `maintenance:${maintenance.id}`,
      kind: 'maintenance',
      domain: 'auto',
      title: maintenance.title,
      detail: details.join(' · '),
      date,
      time: null,
      href: urlFor('maintenances.completion', { id: maintenance.id }),
      taskId: null,
      done: false,
    }
  }

  private equipmentMaintenance(maintenance: DueEquipmentMaintenance, note?: string): AgendaItem {
    return {
      key: `equipment_maintenance:${maintenance.id}`,
      kind: 'equipment_maintenance',
      domain: 'maison',
      title: maintenance.label,
      detail: [maintenance.equipmentName, note].filter(Boolean).join(' · '),
      date: maintenance.dueOn!,
      time: null,
      href: urlFor('equipment_maintenances.completion', { id: maintenance.id }),
      taskId: null,
      done: false,
    }
  }

  private meal(meal: MealPlanRow): AgendaItem {
    return {
      key: `meal:${meal.id}`,
      kind: 'meal',
      domain: 'menu',
      title: meal.recipe.name,
      detail: `${SLOT_LABELS[meal.slot]} · ${meal.servings} pers.`,
      date: meal.plannedOn,
      time: SLOT_TIMES[meal.slot],
      href: urlFor('recipes.show', { id: meal.recipe.id }),
      taskId: null,
      done: false,
    }
  }
}
