import { Router } from 'express'
import { validate } from '../../middlewares/validate.middleware.js'
import { upload, validateImageFile } from '../../middlewares/upload.middleware.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import { renderEmail } from './email-template.render.js'
import {
  createTemplate,
  deleteTemplate,
  getTemplate,
  getTemplates,
  sendTemplate,
  sendTestEmail,
  updateTemplate,
  uploadTemplateImage
} from './email-template.service.js'
import {
  emailPreviewSchema,
  emailTemplateSchema,
  sendEmailSchema,
  templateIdSchema
} from './email-template.validation.js'

// Base path: /api/v1/newsletter/templates (admin auth applied in newsletter.routes.js)
const router = Router()
const checkId = validate(templateIdSchema, 'params')

router.get('/', asyncHandler(async (req, res) => {
  sendResponse(req, res, 200, 'Email templates fetched successfully', await getTemplates())
}))

router.post('/', validate(emailTemplateSchema), asyncHandler(async (req, res) => {
  sendResponse(req, res, 201, 'Email template saved', await createTemplate(req.validated.body))
}))

router.post('/preview', validate(emailPreviewSchema), asyncHandler(async (req, res) => {
  sendResponse(req, res, 200, 'Preview ready', { html: renderEmail(req.validated.body).html })
}))

router.post('/images', upload.single('image'), validateImageFile, asyncHandler(async (req, res) => {
  sendResponse(req, res, 201, 'Image uploaded', await uploadTemplateImage(req.file))
}))

router.get('/:templateId', checkId, asyncHandler(async (req, res) => {
  sendResponse(req, res, 200, 'Email template fetched successfully', await getTemplate(req.validated.params.templateId))
}))

router.put('/:templateId', checkId, validate(emailTemplateSchema), asyncHandler(async (req, res) => {
  const template = await updateTemplate(req.validated.params.templateId, req.validated.body)
  sendResponse(req, res, 200, 'Email template saved', template)
}))

router.delete('/:templateId', checkId, asyncHandler(async (req, res) => {
  await deleteTemplate(req.validated.params.templateId)
  sendResponse(req, res, 200, 'Email template deleted', null)
}))

router.post('/:templateId/test', checkId, asyncHandler(async (req, res) => {
  const result = await sendTestEmail({ templateId: req.validated.params.templateId, userId: req.auth.userId })
  sendResponse(req, res, 200, `Test email sent to ${result.email}`, result)
}))

router.post('/:templateId/send', checkId, validate(sendEmailSchema), asyncHandler(async (req, res) => {
  const result = await sendTemplate(req.validated.params.templateId, req.validated.body.emails)
  sendResponse(req, res, 200, `Delivered to ${result.sent} of ${result.total} email${result.total === 1 ? '' : 's'}`, result)
}))

export default router