import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import TransactionService from '#domains/budget/services/transaction_service'
import {
  incomeFormValidator,
  transactionFiltersValidator,
  transactionUpdateValidator,
  transferFormValidator,
} from '#domains/budget/validators/money'
import BudgetOptionsView from '#views/budget_options_view'
import MoneyView from '#views/money_view'
import { formatAmount } from '#support/format'
import NetWorthView from '#views/net_worth_view'
import ForecastView from '#views/forecast_view'
import RecurringIncomeService from '#domains/budget/services/recurring_income_service'
import AccountService from '#domains/budget/services/account_service'
import SavingsGoalService from '#domains/budget/services/savings_goal_service'
import { MONEY_TABS, type MoneyTab } from '#shared/types/budget'

@inject()
export default class MoneyController {
  constructor(
    private money: MoneyView,
    private transactions: TransactionService,
    private budget: BudgetOptionsView,
    private netWorth: NetWorthView,
    private forecast: ForecastView,
    private incomes: RecurringIncomeService,
    private accounts: AccountService,
    private goals: SavingsGoalService
  ) {}

  async index({ inertia, request }: HttpContext) {
    const asked = request.qs().vue
    const view: MoneyTab = MONEY_TABS.includes(asked) ? asked : 'mois'
    const [overview, netWorth, forecast, recurringIncomes, options, main, savingsGoals] =
      await Promise.all([
        this.money.overview(),
        this.netWorth.withHistory(),
        this.forecast.month(),
        this.incomes.list(),
        this.budget.options(),
        this.accounts.defaultAccount(),
        this.goals.list(),
      ])
    return inertia.render('money', {
      view,
      overview,
      netWorth,
      forecast,
      recurringIncomes,
      accounts: options.accounts,
      defaultAccountId: main?.id ?? null,
      savingsGoals,
    })
  }

  /**
   * « Toutes les transactions »: searched and filtered from the URL; a
   * wrong filter is ignored rather than refused.
   */
  async allTransactions({ inertia, request }: HttpContext) {
    /** The query string splits « 12,50 » on its comma: the search is one text. */
    const qs = request.qs()
    if (Array.isArray(qs.q)) qs.q = qs.q.join(',')
    const [error, query] = await transactionFiltersValidator.tryValidate(qs)
    const input = error ? {} : query
    const [search, options] = await Promise.all([
      this.money.searchTransactions({
        q: input.q || null,
        mois: input.mois ?? null,
        enveloppe:
          input.enveloppe === undefined
            ? null
            : input.enveloppe === 'aucune'
              ? 'aucune'
              : Number(input.enveloppe),
        compte: input.compte ?? null,
        type: input.type ?? null,
        page: input.page ?? 1,
      }),
      this.budget.options(),
    ])
    return inertia.render('money/transactions', { search, options })
  }

  async incomeForm({ inertia }: HttpContext) {
    return inertia.render('money/income', { options: await this.budget.options() })
  }

  async storeIncome({ request, response, session }: HttpContext) {
    const { amount, ...payload } = await request.validateUsing(incomeFormValidator)
    await db.transaction((trx) =>
      this.transactions.recordIncome(
        { ...payload, amountCents: amount, accountId: payload.accountId ?? null },
        trx
      )
    )
    session.flash('success', `Entrée de ${formatAmount(amount)} enregistrée`)
    return response.redirect().toRoute('money')
  }

  async transferForm({ inertia }: HttpContext) {
    return inertia.render('money/transfer', { options: await this.budget.options() })
  }

  async storeTransfer({ request, response, session }: HttpContext) {
    const { amount, ...payload } = await request.validateUsing(transferFormValidator)
    await db.transaction((trx) =>
      this.transactions.transfer({ ...payload, amountCents: amount }, trx)
    )
    session.flash('success', `Virement de ${formatAmount(amount)} enregistré`)
    return response.redirect().toRoute('money')
  }

  /**
   * Deletes a transaction typed by hand, or both legs of a transfer.
   */
  async updateTransaction({ params, request, response, session }: HttpContext) {
    const { amount, ...input } = await request.validateUsing(transactionUpdateValidator)
    await db.transaction((trx) =>
      this.transactions.update(Number(params.id), { ...input, amountCents: amount }, trx)
    )
    session.flash('success', 'Transaction modifiée')
    return response.redirect().back()
  }

  async destroyTransaction({ params, response, session }: HttpContext) {
    await db.transaction((trx) => this.transactions.deleteManual(Number(params.id), trx))
    session.flash('success', 'Transaction supprimée')
    return response.redirect().back()
  }
}
