import { inject } from '@adonisjs/core'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { type DateTime } from 'luxon'
import CareExpense from '#domains/sante/models/care_expense'
import AccountService from '#domains/budget/services/account_service'
import EnvelopeService from '#domains/budget/services/envelope_service'
import TransactionService from '#domains/budget/services/transaction_service'
import { currentUserId } from '#support/actor'
import { fromIsoDate, toIsoDate, today } from '#support/dates'
import {
  carePayerLabels,
  type CareExpenseRow,
  type CarePayer,
  type CareRefund,
  type CareSummary,
} from '#shared/types/sante'

export const CARE_SOURCE = 'care_expense'
export const REFUND_SOURCES: Record<CarePayer, string> = {
  secu: 'care_refund_secu',
  mutuelle: 'care_refund_mutuelle',
}

export type CareInput = {
  label: string
  occurredOn: string
  amount: number
  patient?: string | null
  secu?: number | null
  mutuelle?: number | null
  notes?: string | null
}

const COLUMNS: Record<
  CarePayer,
  { cents: 'secuCents' | 'mutuelleCents'; on: 'secuReceivedOn' | 'mutuelleReceivedOn' }
> = {
  secu: { cents: 'secuCents', on: 'secuReceivedOn' },
  mutuelle: { cents: 'mutuelleCents', on: 'mutuelleReceivedOn' },
}

function refundOf(cents: number | null, receivedOn: DateTime | null): CareRefund | null {
  if (cents === null || cents === 0) return null
  return { cents, receivedOn: receivedOn ? toIsoDate(receivedOn) : null }
}

/**
 * Public service of Santé for the care the household pays (« Soins »):
 * the expense, what the Sécu and the mutuelle should pay back, and each
 * refund once received. The money goes through Budget, filed under Santé.
 */
@inject()
export default class CareService {
  constructor(
    private transactions: TransactionService,
    private envelopes: EnvelopeService,
    private accounts: AccountService
  ) {}

  /** Every care, the latest first. */
  async list(): Promise<CareExpenseRow[]> {
    const [cares, recorded] = await Promise.all([
      CareExpense.query().orderBy('occurred_on', 'desc').orderBy('id', 'desc'),
      db.from('transactions').where('source_type', CARE_SOURCE).select('source_id'),
    ])
    const withExpense = new Set(recorded.map((row) => row.source_id as number))
    return cares.map((care) => this.toRow(care, withExpense.has(care.id)))
  }

  /**
   * What is still awaited, and the last twelve months: paid, and paid
   * back.
   */
  summary(rows: CareExpenseRow[], day: DateTime = today()): CareSummary {
    const since = toIsoDate(day.minus({ months: 12 }))
    const year = rows.filter((row) => row.occurredOn >= since)
    return {
      waitingCents: rows.reduce((total, row) => total + row.waitingCents, 0),
      yearPaidCents: year.reduce((total, row) => total + row.amountCents, 0),
      yearRefundedCents: year.reduce(
        (total, row) =>
          total +
          [row.secu, row.mutuelle].reduce(
            (sum, refund) => sum + (refund?.receivedOn ? refund.cents : 0),
            0
          ),
        0
      ),
    }
  }

  /**
   * A new care; with `record`, its expense goes into Budget (envelope
   * « Santé » when one matches, the default account).
   */
  async create(input: CareInput, record: boolean): Promise<CareExpense> {
    this.check(input)
    return db.transaction(async (trx) => {
      const care = await CareExpense.create(
        { ...this.values(input), createdById: currentUserId() },
        { client: trx }
      )
      if (record) {
        const [envelope, account] = await Promise.all([
          this.envelopes.match(`sante ${input.label}`),
          this.accounts.defaultAccount(trx),
        ])
        await this.transactions.recordExpense(
          {
            amountCents: input.amount,
            label: this.expenseLabel(care),
            occurredOn: input.occurredOn,
            envelopeId: envelope?.id ?? null,
            accountId: account?.id ?? null,
          },
          trx,
          { domain: 'sante', sourceType: CARE_SOURCE, sourceId: care.id }
        )
      }
      return care
    })
  }

  /**
   * Corrects a care; its expense in Budget follows (same envelope and
   * account). A refund already received keeps its amount.
   */
  async update(id: number, input: CareInput): Promise<CareExpense> {
    return db.transaction(async (trx) => {
      const care = await CareExpense.query({ client: trx })
        .where('id', id)
        .forUpdate()
        .firstOrFail()
      const effective = {
        ...input,
        secu: care.secuReceivedOn ? care.secuCents : input.secu,
        mutuelle: care.mutuelleReceivedOn ? care.mutuelleCents : input.mutuelle,
      }
      this.check(effective)
      care.merge(this.values(effective))
      await care.save()
      await this.transactions.correctFromSource(
        CARE_SOURCE,
        care.id,
        { label: this.expenseLabel(care), amountCents: input.amount, occurredOn: input.occurredOn },
        trx
      )
      return care
    })
  }

  /** Removes a care, with its expense and refunds in Budget. */
  async delete(id: number) {
    await db.transaction(async (trx) => {
      const care = await CareExpense.findOrFail(id, { client: trx })
      await this.transactions.deleteForSource(CARE_SOURCE, care.id, trx)
      for (const source of Object.values(REFUND_SOURCES)) {
        await this.transactions.deleteForSource(source, care.id, trx)
      }
      await care.delete()
    })
  }

  /**
   * A refund arrived: its amount (the expected one unless corrected) goes
   * into Budget as money in, on the default account.
   */
  async receive(
    id: number,
    payer: CarePayer,
    input: { amount?: number | null; receivedOn?: string | null }
  ): Promise<CareExpense> {
    return db.transaction(async (trx) => {
      const care = await CareExpense.query({ client: trx })
        .where('id', id)
        .forUpdate()
        .firstOrFail()
      const column = COLUMNS[payer]
      if (care[column.on]) {
        throw new Exception('Ce remboursement est déjà noté', { status: 422 })
      }
      const cents = input.amount ?? care[column.cents]
      if (!cents || cents <= 0) {
        throw new Exception('Indiquez le montant reçu', { status: 422 })
      }
      const on = input.receivedOn ?? toIsoDate(today())
      care[column.cents] = cents
      care[column.on] = fromIsoDate(on)
      await care.save()
      const account = await this.accounts.defaultAccount(trx)
      await this.transactions.recordIncome(
        {
          amountCents: cents,
          label: `Remboursement ${carePayerLabels[payer]} · ${care.label}`,
          occurredOn: on,
          accountId: account?.id ?? null,
        },
        trx,
        { domain: 'sante', sourceType: REFUND_SOURCES[payer], sourceId: care.id }
      )
      return care
    })
  }

  /** Undoes a refund noted by mistake: it is awaited again. */
  async unreceive(id: number, payer: CarePayer, trx?: TransactionClientContract) {
    const run = async (client: TransactionClientContract) => {
      const care = await CareExpense.query({ client }).where('id', id).forUpdate().firstOrFail()
      care[COLUMNS[payer].on] = null
      await care.save()
      await this.transactions.deleteForSource(REFUND_SOURCES[payer], care.id, client)
    }
    await (trx ? run(trx) : db.transaction(run))
  }

  /** The refunds cannot exceed what was paid. */
  private check(input: CareInput) {
    if ((input.secu ?? 0) + (input.mutuelle ?? 0) > input.amount) {
      throw new Exception('Les remboursements dépassent ce qui a été payé', { status: 422 })
    }
  }

  private values(input: CareInput) {
    return {
      label: input.label,
      occurredOn: fromIsoDate(input.occurredOn),
      amountCents: input.amount,
      patient: input.patient?.trim() || null,
      secuCents: input.secu || null,
      mutuelleCents: input.mutuelle || null,
      notes: input.notes?.trim() || null,
    }
  }

  private expenseLabel(care: CareExpense): string {
    return care.patient ? `${care.label} (${care.patient})` : care.label
  }

  private toRow(care: CareExpense, recorded: boolean): CareExpenseRow {
    const secu = refundOf(care.secuCents, care.secuReceivedOn)
    const mutuelle = refundOf(care.mutuelleCents, care.mutuelleReceivedOn)
    const refunds = [secu, mutuelle].filter((refund): refund is CareRefund => refund !== null)
    const waitingCents = refunds
      .filter((refund) => refund.receivedOn === null)
      .reduce((total, refund) => total + refund.cents, 0)
    return {
      id: care.id,
      label: care.label,
      occurredOn: toIsoDate(care.occurredOn),
      amountCents: care.amountCents,
      patient: care.patient,
      secu,
      mutuelle,
      notes: care.notes,
      leftCents: care.amountCents - refunds.reduce((total, refund) => total + refund.cents, 0),
      waitingCents,
      waitingDays:
        waitingCents > 0
          ? Math.max(0, Math.round(today().diff(care.occurredOn.startOf('day'), 'days').days))
          : null,
      recorded,
    }
  }
}
