import { type FormEvent, useEffect, useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { X } from 'lucide-react'
import { urlFor } from '~/client'
import Button from '~/components/ui/button'
import { ICON_STROKE } from '~/lib/icons'
import type { TransactionRow } from '#shared/types/budget'

export type TransactionOptions = {
  envelopes: Array<{ id: number; name: string }>
  accounts: Array<{ id: number; name: string }>
}

const FIELD =
  'h-10 w-full min-w-0 rounded-control border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none disabled:opacity-60'

/** `-1234` → « 12,34 », as typed in French. */
function amountText(cents: number): string {
  const euros = Math.abs(cents) / 100
  return Number.isInteger(euros) ? String(euros) : euros.toFixed(2).replace('.', ',')
}

/**
 * The form, made anew for each transaction (keyed by it): it starts from
 * its values.
 */
function EditForm({
  transaction,
  options,
  onClose,
}: {
  transaction: TransactionRow
  options: TransactionOptions
  onClose: () => void
}) {
  const [label, setLabel] = useState(transaction.label)
  const [amount, setAmount] = useState(amountText(transaction.amountCents))
  const [occurredOn, setOccurredOn] = useState(transaction.occurredOn)
  const [envelopeId, setEnvelopeId] = useState(
    transaction.envelope ? String(transaction.envelope.id) : ''
  )
  const [accountId, setAccountId] = useState(
    transaction.account ? String(transaction.account.id) : ''
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState(false)
  const full = transaction.editing === 'full'
  const income = transaction.amountCents > 0

  const submit = (event: FormEvent) => {
    event.preventDefault()
    router.put(
      urlFor('money.transactions.update', { id: transaction.id }),
      {
        label,
        amount,
        occurredOn,
        envelopeId: envelopeId === '' ? null : Number(envelopeId),
        accountId: accountId === '' ? null : Number(accountId),
      },
      {
        preserveScroll: true,
        onStart: () => setProcessing(true),
        onFinish: () => setProcessing(false),
        onError: (found) => setErrors(found),
        onSuccess: onClose,
      }
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 p-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 id="transaction-dialog-title" className="text-lg font-semibold">
            Modifier {income ? 'l’entrée' : 'la dépense'}
          </h2>
          {!full && (
            <p className="mt-1 text-label text-muted">
              Elle vient d’une fiche (un plein, une facture, un entretien…) : son montant et sa date
              se corrigent sur la fiche. Ici, seule son enveloppe change.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-ink"
        >
          <X size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      </header>

      <label className="flex flex-col gap-1.5">
        <span className="text-label text-muted">Libellé</span>
        <input
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          disabled={!full}
          required
          maxLength={160}
          className={FIELD}
        />
        {errors.label && <span className="text-label text-danger">{errors.label}</span>}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Montant {income ? 'reçu' : 'dépensé'} (€)</span>
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            disabled={!full}
            required
            inputMode="decimal"
            className={FIELD}
          />
          {errors.amount && <span className="text-label text-danger">{errors.amount}</span>}
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Date</span>
          <input
            type="date"
            value={occurredOn}
            onChange={(event) => setOccurredOn(event.target.value)}
            disabled={!full}
            required
            className={FIELD}
          />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Enveloppe</span>
          <select
            value={envelopeId}
            onChange={(event) => setEnvelopeId(event.target.value)}
            className={FIELD}
          >
            <option value="">Sans enveloppe</option>
            {options.envelopes.map((envelope) => (
              <option key={envelope.id} value={envelope.id}>
                {envelope.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Compte</span>
          <select
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
            disabled={!full}
            className={FIELD}
          >
            <option value="">Sans compte</option>
            {options.accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {Object.keys(errors).length > 0 && !errors.label && !errors.amount && (
        <p className="text-label text-danger">{Object.values(errors)[0]}</p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" disabled={processing}>
          Enregistrer
        </Button>
      </div>
    </form>
  )
}

/**
 * Corrects a transaction: everything when it was typed (or may vary on
 * its own, as a salary), only its envelope when it follows from a fiche
 * (a fill-up, a paid bill), which is then corrected on that fiche.
 */
export default function TransactionDialog({
  transaction,
  options,
  onClose,
}: {
  transaction: TransactionRow | null
  options: TransactionOptions
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (transaction && !dialog.open) dialog.showModal()
    if (!transaction && dialog.open) dialog.close()
  }, [transaction])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="transaction-dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-panel bg-surface p-0 text-ink shadow-lift ring-1 ring-border backdrop:bg-ink/30 backdrop:backdrop-blur-sm"
    >
      {transaction && (
        <EditForm
          key={transaction.id}
          transaction={transaction}
          options={options}
          onClose={onClose}
        />
      )}
    </dialog>
  )
}
