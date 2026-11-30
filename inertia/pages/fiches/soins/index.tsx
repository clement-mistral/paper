import { type FormEvent, useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { Check, ChevronRight, Clock, Pencil, Stethoscope, Trash2, Undo2 } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import Button from '~/components/ui/button'
import Page from '~/components/ui/page'
import Section from '~/components/ui/section'
import { cn } from '~/lib/cn'
import { formatAmount, formatDate, todayIso } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import {
  CARE_PAYERS,
  carePayerLabels,
  type CareExpenseRow,
  type CarePayer,
  type CareSummary,
} from '#shared/types/sante'
import type { InertiaProps } from '~/types'

const options = { preserveScroll: true }

const FIELD =
  'h-10 w-full min-w-0 rounded-control border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none'

/** A refund still awaited after this many days is shown late. */
const LATE_DAYS = 30

function centsText(cents: number | null | undefined): string {
  if (!cents) return ''
  const euros = cents / 100
  return Number.isInteger(euros) ? String(euros) : euros.toFixed(2).replace('.', ',')
}

/**
 * Adds a care, or corrects one: what, when, how much, for whom, and what
 * the Sécu and the mutuelle should pay back.
 */
function CareForm({ care, onDone }: { care?: CareExpenseRow; onDone?: () => void }) {
  const [label, setLabel] = useState(care?.label ?? '')
  const [occurredOn, setOccurredOn] = useState(care?.occurredOn ?? todayIso())
  const [amount, setAmount] = useState(centsText(care?.amountCents))
  const [patient, setPatient] = useState(care?.patient ?? '')
  const [secu, setSecu] = useState(centsText(care?.secu?.cents))
  const [mutuelle, setMutuelle] = useState(centsText(care?.mutuelle?.cents))
  const [record, setRecord] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const payload = {
      label,
      occurredOn,
      amount,
      patient: patient.trim() || null,
      secu: secu.trim() || null,
      mutuelle: mutuelle.trim() || null,
      notes: care?.notes ?? null,
      record,
    }
    const handlers = {
      ...options,
      onStart: () => setProcessing(true),
      onFinish: () => setProcessing(false),
      onError: (found: Record<string, string>) => setErrors(found),
      onSuccess: () => {
        setErrors({})
        if (care) onDone?.()
        else {
          setLabel('')
          setAmount('')
          setSecu('')
          setMutuelle('')
        }
      },
    }
    if (care) router.put(urlFor('care.update', { id: care.id }), payload, handlers)
    else router.post(urlFor('care.store'), payload, handlers)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem_9rem]">
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Soin</span>
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Dentiste, lunettes, kiné…"
            required
            maxLength={120}
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Date</span>
          <input
            type="date"
            value={occurredOn}
            onChange={(event) => setOccurredOn(event.target.value)}
            required
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Payé (€)</span>
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            placeholder="60"
            required
            className={FIELD}
          />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
          <span className="text-label text-muted">Pour</span>
          <input
            value={patient}
            onChange={(event) => setPatient(event.target.value)}
            placeholder="facultatif"
            maxLength={80}
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Sécu attendue (€)</span>
          <input
            value={secu}
            onChange={(event) => setSecu(event.target.value)}
            inputMode="decimal"
            placeholder="16,50"
            disabled={!!care?.secu?.receivedOn}
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Mutuelle attendue (€)</span>
          <input
            value={mutuelle}
            onChange={(event) => setMutuelle(event.target.value)}
            inputMode="decimal"
            placeholder="30"
            disabled={!!care?.mutuelle?.receivedOn}
            className={FIELD}
          />
        </label>
      </div>
      {!care && (
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={record}
            onChange={(event) => setRecord(event.target.checked)}
            className="accent-sante size-4"
          />
          Enregistrer la dépense dans Argent
        </label>
      )}
      {Object.keys(errors).length > 0 && (
        <p className="text-label text-danger">{Object.values(errors)[0]}</p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={processing}>
          {care ? 'Enregistrer' : 'Ajouter'}
        </Button>
        {care && (
          <Button variant="ghost" onClick={onDone}>
            Annuler
          </Button>
        )}
      </div>
    </form>
  )
}

/**
 * One refund of a care: awaited (with « Reçu », the amount correctable)
 * or received (with its day, and undo).
 */
function RefundChip({ care, payer }: { care: CareExpenseRow; payer: CarePayer }) {
  const refund = care[payer]
  const [amount, setAmount] = useState(centsText(refund?.cents))
  const [open, setOpen] = useState(false)
  if (!refund) return null
  const label = carePayerLabels[payer]

  if (refund.receivedOn) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft py-1 pr-1 pl-2.5 text-label font-medium text-success">
        <Check size={13} strokeWidth={2.4} aria-hidden="true" />
        {label} {formatAmount(refund.cents)} · reçu le {formatDate(refund.receivedOn)}
        <button
          type="button"
          aria-label={`Annuler le remboursement ${label} de ${care.label}`}
          title="Annuler : le remboursement est de nouveau attendu"
          onClick={() => router.delete(urlFor('care.unreceive', { id: care.id, payer }), options)}
          className="grid size-6 cursor-pointer place-items-center rounded-full hover:bg-success/15"
        >
          <Undo2 size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      </span>
    )
  }

  if (open) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault()
          router.post(
            urlFor('care.receive', { id: care.id }),
            { payer, amount: amount.trim() || null },
            { ...options, onSuccess: () => setOpen(false) }
          )
        }}
        className="flex flex-wrap items-center gap-1.5"
      >
        <label htmlFor={`care-${care.id}-${payer}`} className="text-label text-muted">
          {label} reçue
        </label>
        <input
          id={`care-${care.id}-${payer}`}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          inputMode="decimal"
          className={cn(FIELD, 'h-8 w-24')}
        />
        <Button type="submit" size="sm">
          Noter
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Annuler
        </Button>
      </form>
    )
  }

  const late = (care.waitingDays ?? 0) > LATE_DAYS
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      title="Noter le remboursement reçu"
      className={cn(
        'inline-flex cursor-pointer items-center gap-1.5 rounded-full py-1 pr-2.5 pl-2.5 text-label font-medium ring-1 transition-colors',
        late
          ? 'bg-warning-soft text-warning ring-warning-bar/40 hover:bg-warning-soft/70'
          : 'bg-sante-soft text-sante-ink ring-sante/25 hover:bg-sante-soft/70'
      )}
    >
      <Clock size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
      {label} {formatAmount(refund.cents)} attendue
      <span className="font-semibold">· Reçu ?</span>
    </button>
  )
}

function CareCard({ care }: { care: CareExpenseRow }) {
  const [editing, setEditing] = useState(false)
  if (editing) {
    return (
      <li className="glass p-4">
        <CareForm care={care} onDone={() => setEditing(false)} />
      </li>
    )
  }
  const waiting = care.waitingCents > 0
  return (
    <li
      className={cn(
        'group flex flex-col gap-2.5 rounded-card bg-surface/85 p-4 ring-1 transition-shadow hover:shadow-lift',
        waiting ? 'ring-sante/30' : 'ring-border/70'
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex w-12 shrink-0 flex-col items-center rounded-control bg-sante-soft py-1 text-sante-ink"
        >
          <span className="text-lg leading-tight font-bold tabular-nums">
            {care.occurredOn.slice(8, 10)}
          </span>
          <span className="text-[10px] font-semibold uppercase">
            {new Date(`${care.occurredOn}T12:00:00`).toLocaleDateString('fr-FR', {
              month: 'short',
            })}
          </span>
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold text-ink">{care.label}</span>
          <span className="text-label text-muted">
            {[
              care.patient ? `pour ${care.patient}` : null,
              care.recorded ? 'dans Argent' : 'hors Argent',
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-base font-bold text-ink tabular-nums">
            {formatAmount(care.amountCents)}
          </span>
          <span className="text-label text-muted tabular-nums">
            reste {formatAmount(care.leftCents)}
          </span>
        </div>
        <button
          type="button"
          aria-label={`Modifier ${care.label}`}
          onClick={() => setEditing(true)}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        >
          <Pencil size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Retirer ${care.label}`}
          onClick={() => {
            if (
              window.confirm(
                `Retirer « ${care.label} » ? Sa dépense et ses remboursements quittent Argent.`
              )
            ) {
              router.delete(urlFor('care.destroy', { id: care.id }), options)
            }
          }}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        >
          <Trash2 size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      </div>
      {(care.secu || care.mutuelle) && (
        <div className="flex flex-wrap gap-2">
          {CARE_PAYERS.map((payer) => (
            <RefundChip key={payer} care={care} payer={payer} />
          ))}
        </div>
      )}
    </li>
  )
}

/**
 * « Soins » (Santé): the care paid and what the Sécu and the mutuelle
 * owe, until it is received; each movement goes into Argent.
 */
export default function Care({
  cares,
  summary,
}: InertiaProps<{ cares: CareExpenseRow[]; summary: CareSummary }>) {
  const waiting = cares.filter((care) => care.waitingCents > 0)
  const done = cares.filter((care) => care.waitingCents === 0)

  return (
    <Page
      title="Soins"
      breadcrumb={
        <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5">
          <Link route="fiches.index" className="hover:underline">
            Fiches
          </Link>
          <ChevronRight size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Soins
        </nav>
      }
      description={
        summary.waitingCents > 0
          ? `${formatAmount(summary.waitingCents)} de remboursements attendus.`
          : 'Notez un soin payé et ce que la Sécu et la mutuelle doivent rembourser : Paper suit ce qui reste à recevoir.'
      }
    >
      {cares.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: 'attendus', value: summary.waitingCents, tone: 'text-sante-ink' },
            { label: 'payés sur 12 mois', value: summary.yearPaidCents, tone: 'text-ink' },
            { label: 'remboursés', value: summary.yearRefundedCents, tone: 'text-success' },
          ].map((stat) => (
            <div key={stat.label} className="glass flex min-w-0 flex-col p-3 sm:p-4">
              <span
                className={cn(
                  'truncate text-lg font-bold tracking-tight tabular-nums sm:text-2xl',
                  stat.tone
                )}
              >
                {formatAmount(stat.value)}
              </span>
              <span className="text-label text-muted">{stat.label}</span>
            </div>
          ))}
        </div>
      )}

      <Section title="Ajouter un soin">
        <CareForm />
      </Section>

      {waiting.length > 0 && (
        <section aria-labelledby="care-waiting" className="flex flex-col gap-2">
          <h2
            id="care-waiting"
            className="flex items-center gap-2 text-sm font-semibold text-sante-ink"
          >
            <Stethoscope size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            En attente de remboursement
          </h2>
          <ul className="flex flex-col gap-2">
            {waiting.map((care) => (
              <CareCard key={care.id} care={care} />
            ))}
          </ul>
        </section>
      )}

      {done.length > 0 && (
        <section aria-labelledby="care-done" className="flex flex-col gap-2">
          <h2 id="care-done" className="text-sm font-semibold text-muted">
            Réglés
          </h2>
          <ul className="flex flex-col gap-2">
            {done.map((care) => (
              <CareCard key={care.id} care={care} />
            ))}
          </ul>
        </section>
      )}
    </Page>
  )
}

Care.layout = [AppShell]
