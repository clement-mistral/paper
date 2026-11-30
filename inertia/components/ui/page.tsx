import { type ReactNode } from 'react'
import { Head, usePage } from '@inertiajs/react'
import { cn } from '~/lib/cn'
import { domainOfUrl, PageDomainContext } from '~/lib/page_domain'
import type { Domain } from '#shared/types/domain'

/** Literal classes, for Tailwind to see them. */
const heroes: Record<Domain | 'mixed', string> = {
  mixed: 'hero-mixed',
  budget: 'hero-budget',
  maison: 'hero-maison',
  auto: 'hero-auto',
  menu: 'hero-menu',
  sante: 'hero-sante',
}

/** A bare page's heading: a gradient of its domain. Literal classes. */
const bareHeadings: Record<Domain | 'mixed', string> = {
  mixed: 'from-maison-ink via-auto-ink to-menu-ink',
  budget: 'from-budget-ink to-auto-ink',
  maison: 'from-maison-ink to-menu-ink',
  auto: 'from-auto-ink to-maison-ink',
  menu: 'from-menu-ink to-accent-ink',
  sante: 'from-sante-ink to-auto-ink',
}

/**
 * The drifting glows and the grid of a hero card (`.page-hero`).
 */
export function HeroLights() {
  return (
    <>
      <span aria-hidden="true" className="hero-blob hero-blob-a" />
      <span aria-hidden="true" className="hero-blob hero-blob-b" />
      <span aria-hidden="true" className="hero-grid" />
    </>
  )
}

/**
 * The frame of a page: document title, then a hero card in the colours of
 * the page's domain (found from its URL; violet to blue on the pages that
 * cross the domains) holding the optional breadcrumb, the heading
 * (`heading` when it differs from the document title), the description
 * and the actions. Everything laid on the hero turns white by itself.
 *
 * `bare` drops the hero for a page that brings its own (« Aujourd'hui »):
 * the heading then sits on the canvas, in a gradient. The sections below
 * take the page's domain colour; its blocks come in one after the other
 * (`paper-rise`).
 */
export default function Page({
  title,
  heading,
  breadcrumb,
  description,
  actions,
  wide = false,
  bare = false,
  hero,
  children,
}: {
  title: string
  heading?: ReactNode
  breadcrumb?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  /** A dashboard laid out in a grid takes more room than a page of text. */
  wide?: boolean
  bare?: boolean
  /** The hero's colours, when not those of the page's domain (a project). */
  hero?: Domain | 'mixed'
  children?: ReactNode
}) {
  const domain = domainOfUrl(usePage().url)

  return (
    <PageDomainContext.Provider value={domain}>
      <div
        className={cn(
          'paper-rise mx-auto flex w-full flex-col gap-6 px-4 pt-6 pb-16 sm:gap-8 sm:px-10 sm:pt-10',
          wide ? 'max-w-6xl' : 'max-w-4xl'
        )}
      >
        <Head title={title} />
        <header
          className={cn(
            'flex flex-wrap items-end justify-between gap-x-6 gap-y-4',
            !bare &&
              cn(
                'page-hero rounded-hero px-5 py-7 sm:px-8 sm:py-9',
                heroes[hero ?? domain ?? 'mixed']
              )
          )}
        >
          {!bare && <HeroLights />}
          <div className="min-w-0">
            {breadcrumb && <div className="mb-3 text-label text-muted">{breadcrumb}</div>}
            <h1
              className={cn(
                'text-page font-bold tracking-tight',
                bare
                  ? cn(
                      'bg-linear-to-r bg-clip-text pb-1 text-transparent print:text-ink',
                      bareHeadings[hero ?? domain ?? 'mixed']
                    )
                  : 'sm:text-[2.75rem] sm:leading-[1.1]'
              )}
            >
              {heading ?? title}
            </h1>
            {description && <div className="mt-2 text-sm text-muted">{description}</div>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
        {children}
      </div>
    </PageDomainContext.Provider>
  )
}
