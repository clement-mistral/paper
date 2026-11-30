import { type FormEvent, useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import {
  CalendarClock,
  ChevronRight,
  FileText,
  PackagePlus,
  Pencil,
  Pill,
  Repeat,
  Stethoscope,
  Store,
  Trash2,
} from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import Button from '~/components/ui/button'
import Page from '~/components/ui/page'
import Section from '~/components/ui/section'
import { cn } from '~/lib/cn'
import { formatDate } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import type { MedicationRow } from '#shared/types/sante'
import type { InertiaProps } from '~/types'

type Habit = { id: number; name: string }

const options = { preserveScroll: true }

const FIELD =
  'h-10 w-full min-w-0 rounded-control border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none'

function plural(count: number, word: string): string {
  return `${count} ${word}${count > 1 ? 's' : ''}`
}

function numberOrNull(value: string): number | null {
  return value.trim() === '' ? null : Number(value)
}

/**
 * Adds a medication, or edits one: its name, the habit that takes it,
 * the units per day, the stock and the box, and the prescription.
 */
function MedicationForm({
  medication,
  habits,
  onDone,
}: {
  medication?: MedicationRow
  habits: Habit[]
  onDone?: () => void
}) {
  const [name, setName] = useState(medication?.name ?? '')
  /** A habit id, `new` (« Prendre <nom> ») or `` (none). */
  const [habit, setHabit] = useState(
    medication ? (medication.habitId ? String(medication.habitId) : '') : 'new'
  )
  const [unitsPerDay, setUnitsPerDay] = useState(String(medication?.unitsPerDay ?? 1))
  const [stock, setStock] = useState(medication ? String(medication.stock) : '')
  const [boxSize, setBoxSize] = useState(medication?.boxSize ? String(medication.boxSize) : '')
  const [alertDays, setAlertDays] = useState(String(medication?.alertDays ?? 7))
  const [renewals, setRenewals] = useState(
    medication?.renewalsLeft === null || medication?.renewalsLeft === undefined
      ? ''
      : String(medication.renewalsLeft)
  )
  const [until, setUntil] = useState(medication?.prescriptionUntil ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const payload = {
      name,
      habitId: habit === '' || habit === 'new' ? null : Number(habit),
      newHabit: habit === 'new',
      unitsPerDay: Number(unitsPerDay),
      stock: Number(stock),
      boxSize: numberOrNull(boxSize),
      alertDays: Number(alertDays),
      renewalsLeft: numberOrNull(renewals),
      prescriptionUntil: until || null,
      notes: medication?.notes ?? null,
    }
    const handlers = {
      ...options,
      onStart: () => setProcessing(true),
      onFinish: () => setProcessing(false),
      onError: (found: Record<string, string>) => setErrors(found),
      onSuccess: () => {
        setErrors({})
        if (medication) onDone?.()
        else {
          setName('')
          setStock('')
          setBoxSize('')
          setRenewals('')
          setUntil('')
          setHabit('new')
        }
      },
    }
    if (medication) {
      router.put(urlFor('medications.update', { id: medication.id }), payload, handlers)
    } else router.post(urlFor('medications.store'), payload, handlers)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Médicament</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Lévothyrox 75, pilule…"
            required
            maxLength={120}
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Pris avec l’habitude</span>
          <select
            value={habit}
            onChange={(event) => setHabit(event.target.value)}
            className={FIELD}
          >
            <option value="new">Créer « Prendre {name.trim() === '' ? '…' : name.trim()} »</option>
            {habits.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
            <option value="">Aucune (stock à la main)</option>
          </select>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Par jour</span>
          <input
            type="number"
            min={1}
            max={50}
            value={unitsPerDay}
            onChange={(event) => setUnitsPerDay(event.target.value)}
            required
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">En stock</span>
          <input
            type="number"
            min={0}
            value={stock}
            onChange={(event) => setStock(event.target.value)}
            placeholder="28"
            required
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Par boîte</span>
          <input
            type="number"
            min={1}
            value={boxSize}
            onChange={(event) => setBoxSize(event.target.value)}
            placeholder="30"
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Prévenir (jours)</span>
          <input
            type="number"
            min={0}
            max={90}
            value={alertDays}
            onChange={(event) => setAlertDays(event.target.value)}
            required
            className={FIELD}
          />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Renouvellements restants</span>
          <input
            type="number"
            min={0}
            max={50}
            value={renewals}
            onChange={(event) => setRenewals(event.target.value)}
            placeholder="facultatif"
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-label text-muted">Ordonnance valable jusqu’au</span>
          <input
            type="date"
            value={until}
            onChange={(event) => setUntil(event.target.value)}
            className={FIELD}
          />
        </label>
      </div>
      {Object.keys(errors).length > 0 && (
        <p className="text-label text-danger">{Object.values(errors)[0]}</p>
      )}
      <p className="text-label text-muted">
        Chaque fois que l’habitude est cochée (dans Aujourd’hui ou le bilan), le stock baisse de la
        dose du jour. Avec l’ordonnance, Paper sait s’il faut passer à la pharmacie ou chez le
        médecin.
      </p>
      <div className="flex gap-2">
        <Button type="submit" disabled={processing}>
          {medication ? 'Enregistrer' : 'Ajouter'}
        </Button>
        {medication && (
          <Button variant="ghost" onClick={onDone}>
            Annuler
          </Button>
        )}
      </div>
    </form>
  )
}

/** A new prescription: how many boxes it gives, until when. */
function PrescriptionForm({
  medication,
  onDone,
}: {
  medication: MedicationRow
  onDone: () => void
}) {
  const [renewals, setRenewals] = useState('')
  const [until, setUntil] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    router.put(
      urlFor('medications.prescription', { id: medication.id }),
      { renewalsLeft: numberOrNull(renewals), prescriptionUntil: until || null },
      { ...options, onSuccess: onDone }
    )
  }
  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-2 rounded-control bg-sante-soft/50 p-3 ring-1 ring-sante/20"
    >
      <p className="text-label font-semibold text-sante-ink">Nouvelle ordonnance</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-label text-muted">Boîtes à retirer</span>
          <input
            type="number"
            min={0}
            max={50}
            value={renewals}
            onChange={(event) => setRenewals(event.target.value)}
            placeholder="3"
            className={cn(FIELD, 'h-9')}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-label text-muted">Valable jusqu’au</span>
          <input
            type="date"
            value={until}
            onChange={(event) => setUntil(event.target.value)}
            className={cn(FIELD, 'h-9')}
          />
        </label>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm">
          Enregistrer
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </form>
  )
}

/**
 * One medication: the days its stock covers as a big number and a gauge,
 * the prescription, what to do next, and the box just bought.
 */
function MedicationCard({ medication, habits }: { medication: MedicationRow; habits: Habit[] }) {
  const [mode, setMode] = useState<'view' | 'edit' | 'prescription'>('view')
  const alert = medication.status !== 'ok'
  const full = Math.max(medication.boxSize ?? 0, medication.stock, 1)
  const ratio = Math.min(1, medication.stock / full)
  const canRestock = medication.boxSize !== null && medication.renewalsLeft !== 0

  if (mode === 'edit') {
    return (
      <li id={`medicament-${medication.id}`} className="glass scroll-mt-6 p-4 sm:col-span-2">
        <MedicationForm medication={medication} habits={habits} onDone={() => setMode('view')} />
      </li>
    )
  }

  return (
    <li
      id={`medicament-${medication.id}`}
      className={cn(
        'group flex scroll-mt-6 flex-col gap-3 rounded-card bg-surface/85 p-4 ring-1 transition-shadow hover:shadow-lift',
        medication.status === 'out'
          ? 'ring-danger/40'
          : alert
            ? 'ring-warning-bar/50'
            : 'ring-border/70'
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="page-hero hero-sante hero-flat grid size-10 shrink-0 place-items-center rounded-control shadow-md shadow-sante/30"
        >
          <Pill size={18} strokeWidth={ICON_STROKE} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold text-ink">{medication.name}</span>
          <span className="flex items-center gap-1 text-label text-muted">
            <Repeat size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
            <span className="truncate">
              {medication.habitName
                ? `avec « ${medication.habitName} »`
                : 'sans habitude : stock à la main'}
            </span>
          </span>
        </div>
        <button
          type="button"
          aria-label={`Modifier ${medication.name}`}
          onClick={() => setMode('edit')}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        >
          <Pencil size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Retirer ${medication.name}`}
          onClick={() => {
            if (window.confirm(`Retirer « ${medication.name} » ?`)) {
              router.delete(urlFor('medications.destroy', { id: medication.id }), options)
            }
          }}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        >
          <Trash2 size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="flex items-baseline justify-between gap-2">
          <span
            className={cn(
              'text-2xl font-bold tracking-tight tabular-nums',
              medication.status === 'out'
                ? 'text-danger'
                : alert
                  ? 'text-warning'
                  : 'text-sante-ink'
            )}
          >
            {medication.daysLeft === 0 ? 'Épuisé' : plural(medication.daysLeft, 'jour')}
          </span>
          <span className="text-label text-muted tabular-nums">
            {medication.stock} en stock · {medication.unitsPerDay} par jour
          </span>
        </p>
        <span
          role="img"
          aria-label={`${medication.stock} sur ${full}`}
          className="h-2.5 overflow-hidden rounded-full bg-callout"
        >
          <span
            className={cn(
              'block h-full rounded-full transition-[width] duration-700 ease-paper',
              medication.status === 'out'
                ? 'bg-danger'
                : alert
                  ? 'bg-warning-bar'
                  : 'bg-linear-to-r from-sante to-auto'
            )}
            style={{ width: `${ratio * 100}%` }}
          />
        </span>
        {medication.daysLeft > 0 && (
          <p className="flex items-center gap-1 text-label text-muted">
            <CalendarClock size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
            jusqu’au {formatDate(medication.runOutOn)} inclus
          </p>
        )}
      </div>

      <p className="flex items-start gap-1.5 text-label text-muted">
        <FileText size={13} strokeWidth={ICON_STROKE} aria-hidden="true" className="mt-px" />
        <span className={cn(medication.prescriptionEnding && 'font-semibold text-warning')}>
          {medication.renewalsLeft === null && medication.prescriptionUntil === null
            ? 'Ordonnance non suivie'
            : [
                medication.renewalsLeft === null
                  ? null
                  : medication.renewalsLeft === 0
                    ? 'plus de boîte sur l’ordonnance'
                    : `${plural(medication.renewalsLeft, 'boîte')} à retirer`,
                medication.prescriptionUntil
                  ? `valable jusqu’au ${formatDate(medication.prescriptionUntil)}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
        </span>
      </p>

      {alert && (
        <p
          className={cn(
            'flex items-center gap-2 rounded-control px-3 py-2 text-label font-semibold',
            medication.next === 'doctor'
              ? 'bg-warning-soft text-warning'
              : 'bg-sante-soft text-sante-ink'
          )}
        >
          {medication.next === 'doctor' ? (
            <Stethoscope size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
          ) : (
            <Store size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
          )}
          {medication.next === 'doctor'
            ? 'Prendre rendez-vous chez le médecin pour l’ordonnance'
            : 'Passer à la pharmacie'}
        </p>
      )}

      {mode === 'prescription' ? (
        <PrescriptionForm medication={medication} onDone={() => setMode('view')} />
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={alert && medication.next === 'pharmacy' ? 'primary' : 'secondary'}
            disabled={!canRestock}
            title={
              medication.boxSize === null
                ? 'Indiquez combien contient une boîte (Modifier)'
                : medication.renewalsLeft === 0
                  ? 'Notez d’abord la nouvelle ordonnance'
                  : undefined
            }
            onClick={() =>
              router.post(urlFor('medications.restock', { id: medication.id }), {}, options)
            }
          >
            <PackagePlus size={14} strokeWidth={2} aria-hidden="true" />
            J’ai acheté une boîte
            {medication.boxSize !== null && (
              <span className="tabular-nums opacity-70">+{medication.boxSize}</span>
            )}
          </Button>
          <Button
            size="sm"
            variant={alert && medication.next === 'doctor' ? 'primary' : 'ghost'}
            onClick={() => setMode('prescription')}
          >
            <Stethoscope size={14} strokeWidth={2} aria-hidden="true" />
            Nouvelle ordonnance
          </Button>
        </div>
      )}
    </li>
  )
}

/**
 * « Médicaments » (Santé): the person's own medications. Their stock
 * follows a habit; Paper says when to go to the pharmacy, or to the
 * doctor first for a new prescription.
 */
export default function Medications({
  medications,
  habits,
}: InertiaProps<{ medications: MedicationRow[]; habits: Habit[] }>) {
  const urgent = medications.filter((medication) => medication.status !== 'ok')
  const first = medications[0]

  return (
    <Page
      title="Médicaments"
      breadcrumb={
        <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5">
          <Link route="fiches.index" className="hover:underline">
            Fiches
          </Link>
          <ChevronRight size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Médicaments
        </nav>
      }
      description={
        !first
          ? 'Liez un médicament à une habitude : le stock baisse à chaque prise, et Paper vous prévient avant d’en manquer.'
          : urgent.length > 0
            ? `${plural(urgent.length, 'médicament')} à renouveler bientôt.`
            : `Le plus court : ${first.name}, ${plural(first.daysLeft, 'jour')} de stock.`
      }
    >
      {medications.length > 0 && (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {medications.map((medication) => (
            <MedicationCard key={medication.id} medication={medication} habits={habits} />
          ))}
        </ul>
      )}

      <Section title="Ajouter un médicament">
        <MedicationForm habits={habits} />
      </Section>

      <p className="text-label text-muted">
        Vos médicaments ne sont visibles que par vous. Les rappels (avant d’en manquer, et à la fin
        de l’ordonnance) arrivent avec ceux des échéances.
      </p>
    </Page>
  )
}

Medications.layout = [AppShell]
