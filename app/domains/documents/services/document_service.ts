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

  /**
   * The attachable exists and the person may see it, or a 404 (a private
   * project of someone else does not even show it exists).
   */
  async assertAccess(userId: number, type: AttachableType, id: number) {
    const query = db.from(attachables[type].table).where('id', id)
    if (type === 'personal_project') {
      query.where((visible) => visible.where('user_id', userId).orWhere('shared', true))
    }
    if (!(await query.first())) throw new Exception('Introuvable', { status: 404 })
  }

  /** The documents of one project or fiche, newest first. */
  async forAttachable(type: AttachableType, id: number): Promise<DocumentRow[]> {
    const rows = (await this.select()
      .where({ 'documents.attachable_type': type, 'documents.attachable_id': id })
      .orderBy('documents.created_at', 'desc')
      .orderBy('documents.id', 'desc')) as Row[]
    return rows.map(toRow)
  }

  async add(userId: number, type: AttachableType, id: number, input: DocumentInput) {
    await this.assertAccess(userId, type, id)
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
    await this.touch(type, id)
    return Number(row.id ?? row)
  }

  async update(userId: number, documentId: number, input: Omit<DocumentInput, 'url'>) {
    const document = await this.find(userId, documentId)
    await db
      .from('documents')
      .where('id', document.id)
      .update({ title: input.title?.trim() || null, kind: input.kind, updated_at: new Date() })
  }

  async remove(userId: number, documentId: number) {
    const document = await this.find(userId, documentId)
    await db.from('documents').where('id', document.id).delete()
  }

  /**
   * Every document the person may see, newest first, with the name and
   * page of what it is attached to (« Documents » page).
   */
  async all(userId: number): Promise<DocumentEntry[]> {
    const rows = (await this.visibleTo(this.select(), userId)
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

  /**
   * Hides the documents of the private projects of others (`documents`
   * aliased as such in `query`).
   */
  visibleTo<T extends { whereRaw: (sql: string, bindings: unknown[]) => T }>(
    query: T,
    userId: number
  ): T {
    return query.whereRaw(
      `(documents.attachable_type <> 'personal_project' or exists (
         select 1 from personal_projects p
         where p.id = documents.attachable_id and (p.user_id = ? or p.shared)
       ))`,
      [userId]
    )
  }

  private async find(userId: number, documentId: number) {
    const document = (await db.from('documents').where('id', documentId).first()) as Row | null
    if (!document) throw new Exception('Document introuvable', { status: 404 })
    await this.assertAccess(userId, document.attachable_type, document.attachable_id)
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

  /** A project moves to the top of « Projets » when something is added. */
  private async touch(type: AttachableType, id: number) {
    if (type !== 'personal_project') return
    await db.from('personal_projects').where('id', id).update({ updated_at: new Date() })
  }
}
