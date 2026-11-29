import { urlFor } from '@adonisjs/core/services/url_builder'
import type { AttachableType } from '#shared/types/documents'
import type { Domain } from '#shared/types/domain'

/**
 * Where each kind of attachable lives: its table, the SQL expression of
 * its name, its page and its domain. Table and column names are constants
 * of this file, never input.
 */
export const attachables: Record<
  AttachableType,
  { table: string; name: string; href: (id: number) => string; domain: Domain | null }
> = {
  personal_project: {
    table: 'personal_projects',
    name: 'title',
    href: (id) => urlFor('personal_projects.show', { id }),
    domain: null,
  },
  account: {
    table: 'accounts',
    name: 'name',
    href: (id) => urlFor('accounts.show', { id }),
    domain: 'budget',
  },
  envelope: {
    table: 'envelopes',
    name: 'name',
    href: (id) => urlFor('envelopes.show', { id }),
    domain: 'budget',
  },
  recipe: {
    table: 'recipes',
    name: 'name',
    href: (id) => urlFor('recipes.show', { id }),
    domain: 'menu',
  },
  vehicle: {
    table: 'vehicles',
    name: 'name',
    href: (id) => urlFor('vehicles.show', { id }),
    domain: 'auto',
  },
  home: {
    table: 'homes',
    name: 'name',
    href: (id) => urlFor('homes.show', { id }),
    domain: 'maison',
  },
  equipment: {
    table: 'equipment',
    name: 'name',
    href: (id) => urlFor('equipment.show', { id }),
    domain: 'maison',
  },
  home_project: {
    table: 'projects',
    name: 'title',
    href: (id) => urlFor('projects.show', { id }),
    domain: 'maison',
  },
  claim: {
    table: 'claims',
    name: 'title',
    href: (id) => urlFor('claims.show', { id }),
    domain: 'maison',
  },
  meter: {
    table: 'meters',
    name: 'label',
    href: (id) => urlFor('meters.show', { id }),
    domain: 'maison',
  },
  contract: {
    table: 'contracts',
    name: 'name',
    href: (id) => urlFor('contracts.show', { id }),
    domain: 'maison',
  },
  subscription: {
    table: 'subscriptions',
    name: 'name',
    href: (id) => urlFor('subscriptions.show', { id }),
    domain: 'maison',
  },
  bill: {
    table: 'bills',
    name: "'Facture ' || provider",
    href: (id) => urlFor('bills.show', { id }),
    domain: 'maison',
  },
}
