import { useState } from 'react'
import { router } from '@inertiajs/react'
import { Form, Link } from '@adonisjs/inertia/react'
import { Pencil, Trash2 } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import AmountCell from '~/components/domain/amount_cell'
import FicheBreadcrumb from '~/components/domain/fiche_breadcrumb'
import { Gain, HoldingsTable } from '~/components/domain/portfolio_parts'
import Button, { buttonClasses } from '~/components/ui/button'
import DataTable from '~/components/ui/data_table'
import EmptyState from '~/components/ui/empty_state'
import Input from '~/components/ui/input'
import Page from '~/components/ui/page'
import PropertyList from '~/components/ui/property_list'
import Section from '~/components/ui/section'
import Select from '~/components/ui/select'
import { formatQuantity, formatUnitPrice } from '~/lib/budget'
import { formatAmount, formatDate } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import {
  ASSET_CLASSES,
  ASSET_CLASS_LABELS,
  OPERATION_KINDS,
  OPERATION_LABELS,
  WRAPPER_LABELS,
  type OperationKind,
  type OperationRow,
  type PortfolioAccount,
  type InvestmentPlanRow,
} from '#shared/types/budget'
import type { InertiaProps } from '~/types'
import DocumentsSection from '~/components/domain/documents_section'
import type { DocumentRow } from '#shared/types/documents'

const NEW_LINE = 'new'

/**
 * A purchase, a sale, a dividend or a fee. The fields follow the kind:
 * units and price for a trade, an amount otherwise; a new line asks for
 * its symbol (or its name when it is not quoted).
 */
function OperationForm({
  account,
  holdings,
  today,
}: {
  account: PortfolioAccount
  holdings: Array<{ id: number; name: string; symbol: string | null }>
  today: string
}) {
  /** A crypto wallet is mostly declared as it is: a deposit, in « BTC ». */
  const crypto = account.wrapper === 'crypto'
  const [kind, setKind] = useState<OperationKind>(crypto ? 'deposit' : 'buy')
  const [line, setLine] = useState<string>(holdings[0] ? String(holdings[0].id) : NEW_LINE)
  const trade = kind === 'buy' || kind === 'sell'
  const isNew = line === NEW_LINE

  return (
    <Form
      route="portfolios.operations.store"
      routeParams={{ id: account.id }}
      options={{ preserveScroll: true }}
      resetOnSuccess={['quantity', 'unitPrice', 'fees', 'amount', 'symbol', 'name']}
    >
      {({ errors, processing }) => (
        <div className="flex max-w-2xl flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Opération"
              name="kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as OperationKind)}
              error={errors.kind}
            >
              {OPERATION_KINDS.map((option) => (
                <option key={option} value={option}>
                  {OPERATION_LABELS[option]}
                </option>
              ))}
            </Select>
            <Select
              label="Ligne"
              name={isNew ? undefined : 'holdingId'}
              value={line}
              onChange={(event) => setLine(event.target.value)}
              error={errors.holdingId}
            >
              {holdings.map((holding) => (
                <option key={holding.id} value={holding.id}>
                  {holding.name}
                  {holding.symbol ? ` (${holding.symbol})` : ''}
                </option>
              ))}
              <option value={NEW_LINE}>Nouvelle ligne…</option>
            </Select>
            <Input
              label="Date"
              name="occurredOn"
              type="date"
              defaultValue={today}
              max={today}
              error={errors.occurredOn}
            />
          </div>

          {isNew && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label={crypto ? 'Symbole' : 'Symbole Yahoo Finance'}
                name="symbol"
                placeholder={crypto ? 'BTC' : 'MC.PA'}
                hint={
                  crypto
                    ? 'BTC, ETH, SOL… : valorisé au cours en euros.'
                    : 'Vide pour un fonds non coté (fonds euros…).'
                }
                error={errors.symbol}
              />
              <Input
                label="Nom"
                name="name"
                placeholder={crypto ? 'Bitcoin' : 'LVMH'}
                hint={crypto ? 'Vide : le nom du cours.' : undefined}
                error={errors.name}
              />
              <Select
                label="Classe"
                name="assetClass"
                defaultValue={crypto ? 'crypto' : 'stock'}
                error={errors.assetClass}
              >
                {ASSET_CLASSES.map((option) => (
                  <option key={option} value={option}>
                    {ASSET_CLASS_LABELS[option]}
                  </option>
                ))}
              </Select>
            </div>
          )}

          {kind === 'deposit' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Quantité détenue"
                name="quantity"
                inputMode="decimal"
                placeholder={crypto ? '0,25' : '3'}
                error={errors.quantity}
              />
              <Input
                label="Prix de revient d’une unité (€)"
                name="unitPrice"
                inputMode="decimal"
                placeholder="Facultatif"
                hint="Vide : le cours de ce jour-là. Aucun mouvement d’argent sur le compte."
                error={errors.unitPrice}
              />
            </div>
          )}
          {kind === 'deposit' ? null : trade ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Quantité"
                name="quantity"
                inputMode="decimal"
                placeholder="3"
                error={errors.quantity}
              />
              <Input
                label="Prix d’une unité (€)"
                name="unitPrice"
                inputMode="decimal"
                placeholder="401,50"
                error={errors.unitPrice}
              />
              <Input
                label="Frais"
                name="fees"
                inputMode="decimal"
                placeholder="0,00"
                error={errors.fees}
              />
            </div>
          ) : (
            <Input
              label={kind === 'dividend' ? 'Montant reçu' : 'Montant payé'}
              name="amount"
              inputMode="decimal"
              placeholder="0,00"
              error={errors.amount}
              className="sm:max-w-[calc(33%-0.5rem)]"
            />
          )}

          <div>
            <Button type="submit" disabled={processing}>
              Enregistrer l’opération
            </Button>
          </div>
        </div>
      )}
    </Form>
  )
}

function OperationsTable({ operations }: { operations: OperationRow[] }) {
  return (
    <DataTable
      caption="Opérations"
      rows={operations}
      rowKey={(operation) => operation.id}
      columns={[
        { key: 'date', header: 'Date', cell: (operation) => formatDate(operation.occurredOn) },
        {
          key: 'kind',
          header: 'Opération',
          cell: (operation) => (
            <span>
              {OPERATION_LABELS[operation.kind]}{' '}
              <Link
                route="portfolios.holdings.show"
                routeParams={{ id: operation.holdingId }}
                className="font-medium text-ink hover:underline"
              >
                {operation.holdingName}
              </Link>
            </span>
          ),
        },
        {
          key: 'detail',
          header: 'Détail',
          cell: (operation) =>
            operation.quantity !== null && operation.unitPrice !== null ? (
              <span className="text-muted tabular-nums">
                {formatQuantity(operation.quantity)} × {formatUnitPrice(operation.unitPrice)}
                {operation.feesCents > 0 && ` + ${formatAmount(operation.feesCents)} de frais`}
              </span>
            ) : (
              <span className="text-muted">—</span>
            ),
        },
        {
          key: 'amount',
          header: 'Montant',
          align: 'right',
          cell: (operation) => (
            <AmountCell
              cents={
                operation.kind === 'buy' || operation.kind === 'fee'
                  ? -operation.amountCents
                  : operation.amountCents
              }
              neutral={operation.kind !== 'dividend' && operation.kind !== 'fee'}
              className="text-ink"
            />
          ),
        },
        {
          key: 'delete',
          header: '',
          align: 'right',
          cell: (operation) => (
            <button
              type="button"
              aria-label={`Supprimer l’opération du ${formatDate(operation.occurredOn)}`}
              title="Supprimer"
              onClick={() => {
                if (window.confirm('Supprimer cette opération et son mouvement d’argent ?')) {
                  router.delete(urlFor('portfolios.operations.destroy', { id: operation.id }), {
                    preserveScroll: true,
                  })
                }
              }}
              className="grid size-8 place-items-center rounded-control text-muted hover:bg-hover hover:text-danger"
            >
              <Trash2 size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            </button>
          ),
        },
      ]}
    />
  )
}

/**
 * Monthly contributions: shown in the Agenda and reminded on their day;
 * the purchase is then recorded below, at the price paid.
 */
function Plans({
  account,
  holdings,
  plans,
}: {
  account: PortfolioAccount
  holdings: Array<{ id: number; name: string }>
  plans: InvestmentPlanRow[]
}) {
  return (
    <div className="flex flex-col gap-4">
      {plans.length > 0 && (
        <ul className="divide-y divide-border border-y border-border">
          {plans.map((plan) => (
            <li key={plan.id} className="flex items-center justify-between gap-3 py-2">
              <span className="text-sm text-ink">
                {formatAmount(plan.amountCents)} le {plan.dayOfMonth} de chaque mois
                {plan.holdingName && (
                  <span className="text-label text-muted"> · {plan.holdingName}</span>
                )}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  router.delete(
                    urlFor('portfolios.plans.destroy', { id: account.id, planId: plan.id }),
                    { preserveScroll: true }
                  )
                }
              >
                Supprimer
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Form
        route="portfolios.plans.store"
        routeParams={{ id: account.id }}
        options={{ preserveScroll: true }}
        resetOnSuccess
      >
        {({ errors, processing }) => (
          <div className="flex flex-wrap items-end gap-3">
            <Input
              className="w-32"
              label="Montant (€)"
              name="amount"
              type="number"
              step="0.01"
              min="1"
              required
              error={errors.amount}
            />
            <Input
              className="w-28"
              label="Jour du mois"
              name="dayOfMonth"
              type="number"
              min="1"
              max="28"
              defaultValue="5"
              required
              error={errors.dayOfMonth}
            />
            {holdings.length > 0 && (
              <Select className="w-52" label="Ligne (facultatif)" name="holdingId" defaultValue="">
                <option value="">Toutes</option>
                {holdings.map((holding) => (
                  <option key={holding.id} value={holding.id}>
                    {holding.name}
                  </option>
                ))}
              </Select>
            )}
            <Button type="submit" variant="secondary" disabled={processing}>
              Programmer
            </Button>
          </div>
        )}
      </Form>
    </div>
  )
}

export default function PortfolioShow({
  account,
  operations,
  holdings,
  plans,
  today,
  documents,
}: InertiaProps<{
  account: PortfolioAccount
  operations: OperationRow[]
  holdings: Array<{ id: number; name: string; symbol: string | null }>
  plans: InvestmentPlanRow[]
  today: string
  documents: DocumentRow[]
}>) {
  return (
    <Page
      title={account.name}
      breadcrumb={<FicheBreadcrumb type="placements" />}
      actions={
        <Link
          route="accounts.edit"
          routeParams={{ id: account.id }}
          className={buttonClasses('secondary')}
        >
          <Pencil size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Modifier le compte
        </Link>
      }
    >
      <PropertyList
        properties={[
          {
            label: 'Enveloppe',
            value: account.wrapper ? WRAPPER_LABELS[account.wrapper] : 'Placement',
          },
          { label: 'Banque', value: account.institution ?? '—' },
          {
            label: 'Ouvert le',
            value: account.openedOn ? formatDate(account.openedOn) : '—',
          },
          { label: 'Valeur des lignes', value: formatAmount(account.holdingsCents) },
          {
            label: 'Liquidités',
            value: (
              <Link
                route="accounts.show"
                routeParams={{ id: account.id }}
                className="hover:underline"
              >
                <span className="text-ink tabular-nums">{formatAmount(account.cashCents)}</span>
              </Link>
            ),
          },
          {
            label: 'Total',
            value: <span className="font-medium text-ink">{formatAmount(account.totalCents)}</span>,
          },
          { label: 'Plus-value latente', value: <Gain cents={account.latentCents} /> },
        ]}
      />

      <Section title="Lignes">
        {account.holdings.length > 0 ? (
          <HoldingsTable holdings={account.holdings} />
        ) : (
          <EmptyState title="Aucune ligne pour l’instant">
            Enregistrez un premier achat ci-dessous : la ligne est créée avec lui.
          </EmptyState>
        )}
      </Section>

      <Section title="Versements programmés">
        <Plans account={account} holdings={holdings} plans={plans} />
      </Section>

      <Section title="Nouvelle opération">
        <OperationForm account={account} holdings={holdings} today={today} />
      </Section>

      {operations.length > 0 && (
        <Section title={`Opérations · ${operations.length}`}>
          <OperationsTable operations={operations} />
        </Section>
      )}
      <DocumentsSection attachableType="account" attachableId={account.id} documents={documents} />
    </Page>
  )
}

PortfolioShow.layout = [AppShell]
