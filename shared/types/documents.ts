import type { Domain } from '#shared/types/domain'

/**
 * What a document is. `link` is a plain web link (a product page, an
 * article): every other kind is a document kept elsewhere (Proton Drive).
 */
export const DOCUMENT_KINDS = [
  'quote',
  'invoice',
  'contract',
  'manual',
  'warranty',
  'statement',
  'photo',
  'other',
  'link',
] as const

export type DocumentKind = (typeof DOCUMENT_KINDS)[number]

export const documentKindLabels: Record<DocumentKind, string> = {
  quote: 'Devis',
  invoice: 'Facture',
  contract: 'Contrat',
  manual: 'Notice',
  warranty: 'Garantie',
  statement: 'Relevé',
  photo: 'Photo',
  other: 'Document',
  link: 'Lien',
}

/**
 * What a document can be attached to: a personal project or a fiche.
 */
export const ATTACHABLE_TYPES = [
  'personal_project',
  'account',
  'envelope',
  'recipe',
  'vehicle',
  'home',
  'equipment',
  'home_project',
  'claim',
  'meter',
  'contract',
  'subscription',
  'bill',
] as const

export type AttachableType = (typeof ATTACHABLE_TYPES)[number]

export const attachableLabels: Record<AttachableType, string> = {
  personal_project: 'Projet',
  account: 'Compte',
  envelope: 'Enveloppe',
  recipe: 'Recette',
  vehicle: 'Véhicule',
  home: 'Logement',
  equipment: 'Équipement',
  home_project: 'Travaux',
  claim: 'Sinistre',
  meter: 'Compteur',
  contract: 'Contrat',
  subscription: 'Abonnement',
  bill: 'Facture',
}

export type DocumentRow = {
  id: number
  url: string
  /** Null: shown as its kind (« Facture ») or its site. */
  title: string | null
  kind: DocumentKind
  /** `drive.proton.me`… */
  host: string
  /** Kept on Proton Drive. */
  proton: boolean
  addedBy: string | null
  createdAt: string
}

/** A document with what it is attached to (« Documents » page, search). */
export type DocumentEntry = DocumentRow & {
  attachable: {
    type: AttachableType
    id: number
    name: string
    href: string
    domain: Domain | null
  }
}
