import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import { attachables } from '#domains/documents/attachables'
import type {
  AttachableType,
  DocumentEntry,
  DocumentKind,
  DocumentRow,
} from '#shared/types/documents'

export type DocumentInput = {
  url: string
  title?: string | null
  kind: DocumentKind
}

type Row = {
  id: number
  attachable_type: AttachableType
  attachable_id: number
  url: string
  title: string | null
  kind: DocumentKind
  created_at: Date | string
  added_by: string | null
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** Proton Drive and the other Proton apps share `proton.me`. */
export function isProton(url: string): boolean {
  const host = hostOf(url)
  return host === 'proton.me' || host.endsWith('.proton.me')
}

function toRow(row: Row): DocumentRow {
  const createdAt = row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at
  return {
    id: row.id,
    url: row.url,
    title: row.title,
    kind: row.kind,
    host: hostOf(row.url),
    proton: isProton(row.url),
    addedBy: row.added_by,
    createdAt,
  }
}

/**
 * Documents: links to files kept on Proton Drive (or plain links),
 * attached to a personal project or a fiche. A personal project's
 * documents follow the project: seen by its owner only, unless it is
 * shared with the household; the fiches are the household's.
 */
export default class DocumentService {
  private select() {
    return db
      .from('documents')
      .leftJoin('users', 'users.id', 'documents.created_by_id')
      .select(
        'documents.id',
        'documents.attachable_type',
        'documents.attachable_id',
        'documents.url',
        'documents.title',
        'documents.kind',
        'documents.created_at',
        db.raw("split_part(coalesce(users.full_name, users.email), ' ', 1) as added_by")
      )
  }

  /** The attachable exists, or a 404. */
  private async assertExists(type: AttachableType, id: number) {
    const found = await db.from(attachables[type].table).where('id', id).first()
    if (!found) throw new Exception('Introuvable', { status: 404 })
  }

  /** The documents of one fiche, newest first. */
  async forAttachable(type: AttachableType, id: number): Promise<DocumentRow[]> {
    const rows = (await this.select()
      .where({ 'documents.attachable_type': type, 'documents.attachable_id': id })
      .orderBy('documents.created_at', 'desc')
      .orderBy('documents.id', 'desc')) as Row[]
    return rows.map(toRow)
  }

  async add(userId: number, type: AttachableType, id: number, input: DocumentInput) {
    await this.assertExists(type, id)
    const [row] = await db
      .table('documents')
      .insert({
        attachable_type: type,
        attachable_id: id,
        url: input.url,
        title: input.title?.trim() || null,
        kind: input.kind,
        created_by_id: userId,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning('id')
    return Number(row.id ?? row)
  }

  async update(documentId: number, input: Omit<DocumentInput, 'url'>) {
    const document = await this.find(documentId)
    await db
      .from('documents')
      .where('id', document.id)
      .update({ title: input.title?.trim() || null, kind: input.kind, updated_at: new Date() })
  }

  async remove(documentId: number) {
    const document = await this.find(documentId)
    await db.from('documents').where('id', document.id).delete()
  }

  /**
   * Every document, newest first, with the name and
   * page of what it is attached to (« Documents » page).
   */
  async all(): Promise<DocumentEntry[]> {
    const rows = (await this.select()
      .orderBy('documents.created_at', 'desc')
      .orderBy('documents.id', 'desc')) as Row[]
    const names = await this.namesOf(rows)
    return rows.flatMap((row) => {
      const name = names.get(`${row.attachable_type}:${row.attachable_id}`)
      if (name === undefined) return []
      const meta = attachables[row.attachable_type]
      return [
        {
          ...toRow(row),
          attachable: {
            type: row.attachable_type,
            id: row.attachable_id,
            name,
            href: meta.href(row.attachable_id),
            domain: meta.domain,
          },
        },
      ]
    })
  }

  private async find(documentId: number) {
    const document = (await db.from('documents').where('id', documentId).first()) as Row | null
    if (!document) throw new Exception('Document introuvable', { status: 404 })
    await this.assertExists(document.attachable_type, document.attachable_id)
    return document
  }

  private async namesOf(rows: Row[]): Promise<Map<string, string>> {
    const ids = new Map<AttachableType, Set<number>>()
    for (const row of rows) {
      if (!attachables[row.attachable_type]) continue
      const set = ids.get(row.attachable_type) ?? new Set<number>()
      set.add(row.attachable_id)
      ids.set(row.attachable_type, set)
    }
    const names = new Map<string, string>()
    await Promise.all(
      [...ids].map(async ([type, set]) => {
        const meta = attachables[type]
        const found = await db
          .from(meta.table)
          .whereIn('id', [...set])
          .select('id', db.raw(`${meta.name} as name`))
        for (const row of found) names.set(`${type}:${row.id}`, String(row.name))
      })
    )
    return names
  }
}
