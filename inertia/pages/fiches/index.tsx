import { Link } from '@adonisjs/inertia/react'
import { ChevronRight, FolderOpen } from 'lucide-react'
import { buttonClasses } from '~/components/ui/button'
import AppShell from '~/layouts/app_shell'
import Page from '~/components/ui/page'
import { FICHE_TYPES, ficheHref, ficheMeta } from '~/lib/fiches'
import { cn } from '~/lib/cn'
import { domainMeta } from '~/lib/domains'
import { ICON_STROKE } from '~/lib/icons'
import { DOMAINS } from '#shared/types/domain'

/**
 * Every kind of fiche, grouped by domain, each on its colour.
 */
export default function FichesIndex() {
  const groups = DOMAINS.map((domain) => ({
    domain,
    types: FICHE_TYPES.filter((type) => ficheMeta[type].domain === domain),
  })).filter((group) => group.types.length > 0)

  return (
    <Page
      title="Fiches"
      description="Les objets du quotidien et tout ce qui s’y rattache."
      actions={
        <Link route="documents.index" className={buttonClasses('primary')}>
          <FolderOpen size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Tous les documents
        </Link>
      }
    >
      {groups.map(({ domain, types }) => (
        <section key={domain} className="flex flex-col gap-3">
          <h2
            className={cn('flex items-center gap-2 text-sm font-semibold', domainMeta[domain].ink)}
          >
            <span
              aria-hidden="true"
              className={cn('size-2 rounded-full', domainMeta[domain].bar)}
            />
            {domainMeta[domain].label}
          </h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {types.map((type) => {
              const meta = ficheMeta[type]
              return (
                <li key={type}>
                  <Link
                    href={ficheHref(type)}
                    className={cn(
                      'group flex h-full items-center gap-3 rounded-card p-3 shadow-card ring-1 transition-[box-shadow,transform] duration-200 ease-paper hover:-translate-y-0.5 hover:shadow-lift',
                      domainMeta[meta.domain].tint,
                      domainMeta[meta.domain].ring
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-10 shrink-0 place-items-center rounded-card text-white shadow-sm',
                        domainMeta[meta.domain].bar
                      )}
                    >
                      <meta.icon size={19} strokeWidth={ICON_STROKE} aria-hidden="true" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-sm font-medium text-ink">{meta.label}</span>
                      <span className="line-clamp-2 text-label text-muted">{meta.description}</span>
                    </span>
                    <ChevronRight
                      size={16}
                      strokeWidth={ICON_STROKE}
                      aria-hidden="true"
                      className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                    />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </Page>
  )
}

FichesIndex.layout = [AppShell]
