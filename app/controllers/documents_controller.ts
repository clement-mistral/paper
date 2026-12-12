import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import DocumentService from '#domains/documents/services/document_service'
import { documentUpdateValidator, documentValidator } from '#domains/documents/validators/document'

/**
 * Documents (links to Proton Drive) of the fiches, and the page that
 * gathers them.
 */
@inject()
export default class DocumentsController {
  constructor(private documents: DocumentService) {}

  async index({ inertia }: HttpContext) {
    return inertia.render('fiches/documents/index', {
      documents: await this.documents.all(),
    })
  }

  async store({ request, response, auth, session }: HttpContext) {
    const { attachableType, attachableId, ...input } =
      await request.validateUsing(documentValidator)
    await this.documents.add(auth.getUserOrFail().id, attachableType, attachableId, input)
    session.flash('success', input.kind === 'link' ? 'Lien ajouté' : 'Document ajouté')
    return response.redirect().back()
  }

  async update({ request, response, params }: HttpContext) {
    const input = await request.validateUsing(documentUpdateValidator)
    await this.documents.update(Number(params.id), input)
    return response.redirect().back()
  }

  async destroy({ response, params }: HttpContext) {
    await this.documents.remove(Number(params.id))
    return response.redirect().back()
  }
}
