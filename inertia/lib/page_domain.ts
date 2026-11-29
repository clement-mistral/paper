import { createContext, useContext } from 'react'
import { urlFor } from '~/client'
import { FICHE_TYPES, ficheHref, ficheMeta } from '~/lib/fiches'
import type { Domain } from '#shared/types/domain'

function pathOf(url: string): string {
  const path = url.split(/[?#]/)[0]
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

function under(path: string, href: string): boolean {
  return path === href || path.startsWith(`${href}/`)
}

/**
 * The domain a page belongs to, from its URL: a fiche takes its type's
 * domain, « Argent » is Budget's, « Repas de la semaine » and « Préparer les courses » Menu's. The
 * pages that cross the domains (Aujourd'hui, Agenda, Listes…) have none.
 */
export function domainOfUrl(url: string): Domain | null {
  const path = pathOf(url)
  if (under(path, urlFor('money'))) return 'budget'
  if (under(path, urlFor('meals.week'))) return 'menu'
  if (under(path, urlFor('shopping.prepare'))) return 'menu'
  for (const type of FICHE_TYPES) {
    if (under(path, ficheHref(type))) return ficheMeta[type].domain
  }
  return null
}

/**
 * The domain of the page being shown: its sections take its colour unless
 * they say otherwise.
 */
export const PageDomainContext = createContext<Domain | null>(null)

export function usePageDomain(): Domain | null {
  return useContext(PageDomainContext)
}
