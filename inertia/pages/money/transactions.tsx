import { useEffect, useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import TransactionTable from '~/components/domain/transaction_table'
import Page from '~/components/ui/page'
import { cn } from '~/lib/cn'
import { formatAmount, formatMonthLong } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import type { TransactionFilters, TransactionSearch } from '#shared/types/budget'
import type { BudgetOptions } from '#shared/types/maison'
import type { InertiaProps } from '~/types'

const TYPES: Array<{ value: TransactionFilters['type']; label: string }> = [
  { value: null, label: 'Tout' },
  { value: 'depenses', label: 'Dépenses' },
  { value: 'entrees', label: 'Entrées' },
  { value: 'virements', label: 'Virements' },
]

const signed = (cents: number) => `${cents >= 0 ? '+' : '−'}${formatAmount(Math.abs(cents))}`

/** The filters as the URL's query string (empty ones left out). */
function hrefOf(filters: TransactionFilters): string {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.mois) params.set('mois', filters.mois)
  if (filters.enveloppe !== null) params.set('enveloppe', String(filters.enveloppe))
  if (filters.compte !== null) params.set('compte', String(filters.compte))
  if (filters.type) params.set('type', filters.type)
  if (filters.page > 1) params.set('page', String(filters.page))
  const query = params.toString()
  return query ? `${urlFor('money.transactions')}?${query}` : urlFor('money.transactions')
}

/** The 24 last months, newest first (`YYYY-MM`). */
function lastMonths(count = 24): string[] {
  const now = new Date()
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  })
}

const SELECT =
  'h-10 min-w-0 rounded-control border border-border bg-surface px-2.5 text-sm text-ink focus:border-accent focus:outline-none'

/**
 * « Toutes les transactions »: searched by label or amount, filtered by
 * month, envelope, account and type, with the sums of the selection; all
 * of it in the URL.
 */
export default function Transactions({
  search,
  options,
}: InertiaProps<{ search: TransactionSearch; options: BudgetOptions }>) {
  const { filters } = search
  const [text, setText] = useState(filters.q ?? '')
  const first = useRef(true)

  const go = (changes: Partial<TransactionFilters>) =>
    router.get(
      hrefOf({ ...filters, page: 1, ...changes }),
      {},
      { preserveState: true, preserveScroll: true, replace: true }
    )

  /** Typing searches after a short pause. */
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const timer = setTimeout(() => {
      if ((filters.q ?? '') !== text.trim()) go({ q: text.trim() || null })
    }, 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  const months = lastMonths()
  if (filters.mois && !months.includes(filters.mois)) months.push(filters.mois)
  const filtered =
    filters.q !== null ||
    filters.mois !== null ||
    filters.enveloppe !== null ||
    filters.compte !== null ||
    filters.type !== null
  const balance = search.incomeCents - search.spentCents

  return (
    <Page
      wide
      title="Transactions"
      breadcrumb={
        <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5">
          <Link route="money" className="hover:underline">
            Argent
          </Link>
          <ChevronRight size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Transactions
        </nav>
      }
      description="Cherchez par libellé ou par montant, filtrez par mois, enveloppe, compte."
    >
      <section aria-label="Filtres" className="glass flex flex-col gap-3 p-4">
        <div className="relative">
          <Search
            size={16}
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <label htmlFor="transactions-search" className="sr-only">
            Chercher une transaction
          </label>
          <input
            id="transactions-search"
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Leclerc, essence, 12,50…"
            autoComplete="off"
            className="h-11 w-full rounded-control border border-border bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className="text-label text-muted">Mois</span>
            <select
              value={filters.mois ?? ''}
              onChange={(event) => go({ mois: event.target.value || null })}
              className={SELECT}
            >
              <option value="">Tous les mois</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {formatMonthLong(month)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-label text-muted">Enveloppe</span>
            <select
              value={filters.enveloppe === null ? '' : String(filters.enveloppe)}
              onChange={(event) =>
                go({
                  enveloppe:
                    event.target.value === ''
                      ? null
                      : event.target.value === 'aucune'
                        ? 'aucune'
                        : Number(event.target.value),
                })
              }
              className={SELECT}
            >
              <option value="">Toutes les enveloppes</option>
              <option value="aucune">Sans enveloppe</option>
              {options.envelopes.map((envelope) => (
                <option key={envelope.id} value={envelope.id}>
                  {envelope.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-label text-muted">Compte</span>
            <select
              value={filters.compte === null ? '' : String(filters.compte)}
              onChange={(event) =>
                go({ compte: event.target.value === '' ? null : Number(event.target.value) })
              }
              className={SELECT}
            >
              <option value="">Tous les comptes</option>
              {options.accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Type" className="flex gap-1 rounded-control bg-callout p-1">
            {TYPES.map((type) => (
              <button
                key={type.label}
                type="button"
                aria-pressed={filters.type === type.value}
                onClick={() => go({ type: type.value })}
                className={cn(
                  'h-8 cursor-pointer rounded-[9px] px-3 text-label font-semibold transition-colors',
                  filters.type === type.value
                    ? 'bg-surface text-ink shadow-card'
                    : 'text-muted hover:text-ink'
                )}
              >
                {type.label}
              </button>
            ))}
          </div>
          {filtered && (
            <Link
              href={urlFor('money.transactions')}
              onClick={() => setText('')}
              className="inline-flex h-9 items-center gap-1 rounded-control px-2.5 text-label font-medium text-muted hover:bg-hover hover:text-ink"
            >
              <X size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
              Effacer les filtres
            </Link>
          )}
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <dt className="text-label text-muted">Transactions</dt>
          <dd className="text-2xl font-bold tabular-nums">{search.count}</dd>
        </div>
        <div>
          <dt className="text-label text-muted">Dépensé</dt>
          <dd className="text-2xl font-bold tabular-nums">{formatAmount(search.spentCents)}</dd>
        </div>
        <div>
          <dt className="text-label text-muted">Entré</dt>
          <dd className="text-2xl font-bold text-success tabular-nums">
            {formatAmount(search.incomeCents)}
          </dd>
        </div>
        <div>
          <dt className="text-label text-muted">Solde</dt>
          <dd
            className={cn(
              'text-2xl font-bold tabular-nums',
              balance < 0 ? 'text-danger' : 'text-success'
            )}
          >
            {signed(balance)}
          </dd>
        </div>
      </dl>

      <section aria-label="Résultats" className="glass p-2 sm:p-4">
        {search.rows.length === 0 ? (
          <p className="px-2 py-10 text-center text-sm text-muted">
            {filtered ? 'Aucune transaction ne correspond.' : 'Aucune transaction pour l’instant.'}
          </p>
        ) : (
          <TransactionTable transactions={search.rows} allowDelete options={options} />
        )}
      </section>

      {search.pages > 1 && (
        <nav
          aria-label="Pages"
          className="glass flex items-center justify-between gap-2 p-1.5 text-label"
        >
          {filters.page > 1 ? (
            <Link
              href={hrefOf({ ...filters, page: filters.page - 1 })}
              className="inline-flex h-9 items-center gap-1 rounded-control px-2.5 font-medium hover:bg-hover"
            >
              <ChevronLeft size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
              Plus récentes
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Page {filters.page} sur {search.pages}
          </span>
          {filters.page < search.pages ? (
            <Link
              href={hrefOf({ ...filters, page: filters.page + 1 })}
              className="inline-flex h-9 items-center gap-1 rounded-control px-2.5 font-medium hover:bg-hover"
            >
              Plus anciennes
              <ChevronRight size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </Page>
  )
}

Transactions.layout = [AppShell]
