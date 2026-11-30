import { useMemo, useState } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { ChevronRight, FolderOpen, Search } from 'lucide-react'
import AppShell from '~/layouts/app_shell'
import { DocumentCard, documentIcons, documentTitle } from '~/components/domain/documents_section'
import Page from '~/components/ui/page'
import { cn } from '~/lib/cn'
import { domainMeta } from '~/lib/domains'
import { ICON_STROKE } from '~/lib/icons'
import {
  DOCUMENT_KINDS,
  attachableLabels,
  documentKindLabels,
  type DocumentEntry,
  type DocumentKind,
} from '#shared/types/documents'
import type { InertiaProps } from '~/types'

function plain(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Literal classes, for Tailwind to see them. */
const dots = {
  budget: 'bg-budget',
  maison: 'bg-maison',
  auto: 'bg-auto',
  menu: 'bg-menu',
  sante: 'bg-sante',
} as const

/**
 * « Documents »: every link to Proton Drive (and the web) of the projects
 * and fiches, by what it is attached to; filtered by kind and by text.
 */
export default function DocumentsIndex({
  documents,
}: InertiaProps<{ documents: DocumentEntry[] }>) {
  const [kind, setKind] = useState<DocumentKind | null>(null)
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const map = new Map<DocumentKind, number>()
    for (const document of documents) map.set(document.kind, (map.get(document.kind) ?? 0) + 1)
    return map
  }, [documents])

  const groups = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean)
    const shown = documents.filter((document) => {
      if (kind && document.kind !== kind) return false
      const text = plain(
        [
          documentTitle(document),
          documentKindLabels[document.kind],
          document.attachable.name,
          attachableLabels[document.attachable.type],
          document.host,
        ].join(' ')
      )
      return words.every((word) => text.includes(word))
    })
    const byAttachable = new Map<string, { entry: DocumentEntry; documents: DocumentEntry[] }>()
    for (const document of shown) {
      const key = `${document.attachable.type}:${document.attachable.id}`
      const group = byAttachable.get(key) ?? { entry: document, documents: [] }
      group.documents.push(document)
      byAttachable.set(key, group)
    }
    return [...byAttachable.values()]
  }, [documents, kind, query])

  return (
    <Page
      title="Documents"
      breadcrumb={
        <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5">
          <Link route="fiches.index" className="hover:underline">
            Fiches
          </Link>
          <ChevronRight size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Documents
        </nav>
      }
      description={`${documents.length} lien${documents.length > 1 ? 's' : ''} vers Proton Drive et le web, rangés par projet et par fiche.`}
    >
      {documents.length === 0 ? (
        <div className="glass flex flex-col items-center gap-2 px-6 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-card bg-accent text-on-accent shadow-lg shadow-accent/30">
            <FolderOpen size={22} strokeWidth={ICON_STROKE} aria-hidden="true" />
          </span>
          <p className="text-sm font-medium">Aucun document pour l’instant</p>
          <p className="max-w-md text-label text-muted">
            Sur un projet ou une fiche (un véhicule, le logement, un contrat…), « Ajouter un
            document » : collez le lien de partage Proton Drive d’un devis, d’une facture, d’une
            notice.
          </p>
        </div>
      ) : (
        <>
          <div className="glass flex flex-col gap-3 p-4">
            <div className="relative">
              <Search
                size={16}
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
              />
              <label htmlFor="documents-search" className="sr-only">
                Chercher un document
              </label>
              <input
                id="documents-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Chercher : facture, Clio, chaudière…"
                className="h-10 w-full rounded-control border border-border bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
            </div>
            <div role="group" aria-label="Filtrer par type" className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={kind === null}
                onClick={() => setKind(null)}
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-label font-medium transition-colors',
                  kind === null
                    ? 'bg-accent text-on-accent shadow-md shadow-accent/30'
                    : 'bg-callout text-ink hover:bg-hover'
                )}
              >
                Tous
                <span className="tabular-nums opacity-80">{documents.length}</span>
              </button>
              {DOCUMENT_KINDS.filter((value) => counts.has(value)).map((value) => {
                const Icon = documentIcons[value]
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={kind === value}
                    onClick={() => setKind(kind === value ? null : value)}
                    className={cn(
                      'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-label font-medium transition-colors',
                      kind === value
                        ? 'bg-accent text-on-accent shadow-md shadow-accent/30'
                        : 'bg-callout text-ink hover:bg-hover'
                    )}
                  >
                    <Icon size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
                    {documentKindLabels[value]}
                    <span className="tabular-nums opacity-80">{counts.get(value)}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {groups.length === 0 ? (
            <p className="text-center text-sm text-muted">Aucun document ne correspond.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {groups.map(({ entry, documents: items }) => (
                <section
                  key={`${entry.attachable.type}:${entry.attachable.id}`}
                  className={cn(
                    'flex flex-col gap-3 rounded-panel p-4 shadow-card ring-1 sm:p-5',
                    entry.attachable.domain
                      ? cn(
                          domainMeta[entry.attachable.domain].tint,
                          domainMeta[entry.attachable.domain].ring
                        )
                      : 'glass ring-transparent'
                  )}
                >
                  <header className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-2.5 shrink-0 rounded-full',
                        entry.attachable.domain ? dots[entry.attachable.domain] : 'bg-accent'
                      )}
                    />
                    <h2 className="min-w-0 truncate text-base font-semibold">
                      <Link href={entry.attachable.href} className="hover:underline">
                        {entry.attachable.name}
                      </Link>
                    </h2>
                    <span
                      className={cn(
                        'text-label',
                        entry.attachable.domain
                          ? domainMeta[entry.attachable.domain].ink
                          : 'text-accent-ink'
                      )}
                    >
                      {attachableLabels[entry.attachable.type]}
                    </span>
                  </header>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {items.map((document) => (
                      <li key={document.id}>
                        <DocumentCard document={document} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </Page>
  )
}

DocumentsIndex.layout = [AppShell]
