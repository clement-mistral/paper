import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import DocumentService from '#domains/documents/services/document_service'
import { documentUpdateValidator, documentValidator } from '#domains/documents/validators/document'

/**
 * Documents (links to Proton Drive) of projects and fiches, and the page
 * that gathers them. Access is checked by the service.
 */
@inject()
export default class DocumentsController {
  constructor(private documents: DocumentService) {}

  async index({ inertia, auth }: HttpContext) {
    return inertia.render('fiches/documents/index', {
      documents: await this.documents.all(auth.getUserOrFail().id),
    })
  }

  async store({ request, response, auth, session }: HttpContext) {
    const { attachableType, attachableId, ...input } =
      await request.validateUsing(documentValidator)
    await this.documents.add(auth.getUserOrFail().id, attachableType, attachableId, input)
    session.flash('success', input.kind === 'link' ? 'Lien ajouté' : 'Document ajouté')
    return response.redirect().back()
  }

  async update({ request, response, params, auth }: HttpContext) {
    const input = await request.validateUsing(documentUpdateValidator)
    await this.documents.update(auth.getUserOrFail().id, Number(params.id), input)
    return response.redirect().back()
  }

  async destroy({ response, params, auth }: HttpContext) {
    await this.documents.remove(auth.getUserOrFail().id, Number(params.id))
    return response.redirect().back()
  }
}
