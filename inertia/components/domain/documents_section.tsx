import { type FormEvent, type ReactNode, useState } from 'react'
import { router } from '@inertiajs/react'
import {
  BookOpen,
  Calculator,
  ExternalLink,
  FileSignature,
  FileSpreadsheet,
  FileText,
  Image,
  Link2,
  Lock,
  Pencil,
  Plus,
  ReceiptText,
  ShieldCheck,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { urlFor } from '~/client'
import Button from '~/components/ui/button'
import Section from '~/components/ui/section'
import { cn } from '~/lib/cn'
import { ICON_STROKE } from '~/lib/icons'
import {
  DOCUMENT_KINDS,
  documentKindLabels,
  type AttachableType,
  type DocumentKind,
  type DocumentRow,
} from '#shared/types/documents'

/** Proton Drive: where a share link is made (« Obtenir le lien »). */
const PROTON_DRIVE = 'https://drive.proton.me'

export const documentIcons: Record<DocumentKind, LucideIcon> = {
  quote: Calculator,
  invoice: ReceiptText,
  contract: FileSignature,
  manual: BookOpen,
  warranty: ShieldCheck,
  statement: FileSpreadsheet,
  photo: Image,
  other: FileText,
  link: Link2,
}

/** Literal classes, for Tailwind to see them. */
export const documentTones: Record<DocumentKind, string> = {
  quote: 'bg-auto text-white dark:text-bg shadow-auto/30',
  invoice: 'bg-menu text-white dark:text-bg shadow-menu/30',
  contract: 'bg-maison text-white dark:text-bg shadow-maison/30',
  manual: 'bg-budget text-white dark:text-bg shadow-budget/30',
  warranty: 'bg-success text-white dark:text-bg shadow-success/30',
  statement: 'bg-auto text-white dark:text-bg shadow-auto/30',
  photo: 'bg-menu text-white dark:text-bg shadow-menu/30',
  other: 'bg-accent text-on-accent shadow-accent/30',
  link: 'bg-ink/70 text-bg shadow-ink/20',
}

function isProtonUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname
    return host === 'proton.me' || host.endsWith('.proton.me')
  } catch {
    return false
  }
}

export function documentTitle(document: DocumentRow): string {
  if (document.title) return document.title
  return document.kind === 'link' ? document.host : documentKindLabels[document.kind]
}

function KindSelect({
  id,
  value,
  onChange,
}: {
  id: string
  value: DocumentKind
  onChange: (kind: DocumentKind) => void
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value as DocumentKind)}
      className="h-10 rounded-control border border-border bg-surface px-2.5 text-sm text-ink focus:border-accent focus:outline-none"
    >
      {DOCUMENT_KINDS.map((kind) => (
        <option key={kind} value={kind}>
          {documentKindLabels[kind]}
        </option>
      ))}
    </select>
  )
}

const FIELD =
  'h-10 w-full min-w-0 rounded-control border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none'

/**
 * Paste a link: a Proton Drive one is a document (its kind to choose), any
 * other a plain link, unless said otherwise.
 */
function AddDocument({
  attachableType,
  attachableId,
  onDone,
}: {
  attachableType: AttachableType
  attachableId: number
  onDone: () => void
}) {
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<DocumentKind>('other')
  const [kindTouched, setKindTouched] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const changeUrl = (value: string) => {
    setUrl(value)
    if (!kindTouched && value.trim() !== '') setKind(isProtonUrl(value.trim()) ? 'other' : 'link')
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    router.post(
      urlFor('documents.store'),
      { attachableType, attachableId, url: url.trim(), title: title.trim() || null, kind },
      {
        preserveScroll: true,
        onStart: () => setProcessing(true),
        onFinish: () => setProcessing(false),
        onError: (errors) => setError(errors.url ?? Object.values(errors)[0] ?? null),
        onSuccess: () => {
          setUrl('')
          setTitle('')
          setKindTouched(false)
          setError(null)
          onDone()
        },
      }
    )
  }

  const prefix = `document-${attachableType}-${attachableId}`
  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-card bg-surface/70 p-3 ring-1 ring-border"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${prefix}-url`} className="text-label text-muted">
          Lien de partage
        </label>
        <input
          id={`${prefix}-url`}
          type="url"
          inputMode="url"
          required
          autoFocus
          value={url}
          onChange={(event) => changeUrl(event.target.value)}
          placeholder="https://drive.proton.me/urls/…"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${prefix}-error` : `${prefix}-hint`}
          className={FIELD}
        />
        {error ? (
          <p id={`${prefix}-error`} className="text-label text-danger">
            {error}
          </p>
        ) : (
          <p id={`${prefix}-hint`} className="text-label text-muted">
            Dans{' '}
            <a
              href={PROTON_DRIVE}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-ink underline underline-offset-2"
            >
              Proton Drive
            </a>{' '}
            : clic droit sur le fichier → « Obtenir le lien », puis collez-le ici.
          </p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${prefix}-title`} className="text-label text-muted">
            Nom (facultatif)
          </label>
          <input
            id={`${prefix}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Devis carreleur, notice du lave-linge…"
            maxLength={200}
            className={FIELD}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${prefix}-kind`} className="text-label text-muted">
            Type
          </label>
          <KindSelect
            id={`${prefix}-kind`}
            value={kind}
            onChange={(value) => {
              setKind(value)
              setKindTouched(true)
            }}
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={processing || url.trim() === ''}>
          Ajouter
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </form>
  )
}

function EditDocument({ document, onDone }: { document: DocumentRow; onDone: () => void }) {
  const [title, setTitle] = useState(document.title ?? '')
  const [kind, setKind] = useState<DocumentKind>(document.kind)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    router.patch(
      urlFor('documents.update', { id: document.id }),
      { title: title.trim() || null, kind },
      { preserveScroll: true, onSuccess: onDone }
    )
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <label htmlFor={`document-${document.id}-title`} className="sr-only">
        Nom
      </label>
      <input
        id={`document-${document.id}-title`}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={documentKindLabels[kind]}
        maxLength={200}
        autoFocus
        className={FIELD}
      />
      <label htmlFor={`document-${document.id}-kind`} className="sr-only">
        Type
      </label>
      <KindSelect id={`document-${document.id}-kind`} value={kind} onChange={setKind} />
      <div className="flex gap-1">
        <Button type="submit" size="sm">
          Enregistrer
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </form>
  )
}

/**
 * One document as a card: an icon of its kind, its name, and where it is
 * kept. The card opens it (in a new tab).
 */
export function DocumentCard({
  document,
  context,
  actions,
}: {
  document: DocumentRow
  /** Shown under the name (what it is attached to, on « Documents »). */
  context?: ReactNode
  actions?: ReactNode
}) {
  const Icon = documentIcons[document.kind]
  return (
    <div className="group relative flex items-center gap-3 rounded-card bg-surface/85 p-3 ring-1 ring-border/70 transition-[box-shadow,transform] duration-200 ease-paper hover:-translate-y-0.5 hover:shadow-lift">
      <span
        aria-hidden="true"
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-control shadow-md',
          documentTones[document.kind]
        )}
      >
        <Icon size={18} strokeWidth={ICON_STROKE} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <a
          href={document.url}
          target="_blank"
          rel="noopener noreferrer"
          className="truncate text-sm font-medium text-ink after:absolute after:inset-0 after:rounded-card hover:underline"
        >
          {documentTitle(document)}
          <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
        </a>
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-label text-muted">
          <span>{documentKindLabels[document.kind]}</span>
          {document.proton ? (
            <span className="inline-flex items-center gap-1 font-medium text-maison-ink">
              <Lock size={11} strokeWidth={2.2} aria-hidden="true" />
              Proton Drive
            </span>
          ) : document.kind !== 'link' || document.title ? (
            <span className="truncate">{document.host}</span>
          ) : null}
          {context}
        </span>
      </div>
      <ExternalLink
        size={15}
        strokeWidth={ICON_STROKE}
        aria-hidden="true"
        className="shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100"
      />
      {actions && <div className="relative z-10 flex shrink-0 gap-0.5">{actions}</div>}
    </div>
  )
}

/**
 * The documents of a project or a fiche: links to Proton Drive (devis,
 * factures, notices…) and to the web.
 */
export default function DocumentsSection({
  attachableType,
  attachableId,
  documents,
  className,
}: {
  attachableType: AttachableType
  attachableId: number
  documents: DocumentRow[]
  className?: string
}) {
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)

  return (
    <Section title="Documents" className={cn('@container', className)}>
      {documents.length === 0 && !adding && (
        <p className="text-label text-muted">
          Devis, factures, notices, photos… gardés sur Proton Drive : collez leur lien de partage
          pour les retrouver ici.
        </p>
      )}

      {documents.length > 0 && (
        <ul className="grid gap-2 @lg:grid-cols-2">
          {documents.map((document) => (
            <li key={document.id} className={cn(editing === document.id && '@lg:col-span-2')}>
              {editing === document.id ? (
                <div className="rounded-card bg-surface/85 p-3 ring-1 ring-border">
                  <EditDocument document={document} onDone={() => setEditing(null)} />
                </div>
              ) : (
                <DocumentCard
                  document={document}
                  actions={
                    <>
                      <button
                        type="button"
                        aria-label={`Modifier ${documentTitle(document)}`}
                        onClick={() => setEditing(document.id)}
                        className="grid size-8 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                      >
                        <Pencil size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Retirer ${documentTitle(document)}`}
                        onClick={() =>
                          router.delete(urlFor('documents.destroy', { id: document.id }), {
                            preserveScroll: true,
                          })
                        }
                        className="grid size-8 cursor-pointer place-items-center rounded-control text-muted hover:bg-hover hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                      >
                        <Trash2 size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
                      </button>
                    </>
                  }
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <AddDocument
          attachableType={attachableType}
          attachableId={attachableId}
          onDone={() => setAdding(false)}
        />
      ) : (
        <div>
          <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
            <Plus size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Ajouter un document ou un lien
          </Button>
        </div>
      )}
    </Section>
  )
}
