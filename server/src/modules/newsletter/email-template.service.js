import { ApiError } from '../../utils/ApiError.js'
import User from '../user/user.model.js'
import { uploadToCloudinary } from '../upload/upload.service.js'
import EmailTemplate from './email-template.model.js'
import { renderEmail } from './email-template.render.js'
import { deliverEmail, getSubscriberEmails } from './newsletter.service.js'

const findTemplateById = async templateId => {
  const template = await EmailTemplate.findById(templateId)

  if (!template) {
    throw new ApiError(404, 'Email template not found')
  }

  return template
}

export const getTemplates = async () => {
  return EmailTemplate.find().sort({ updatedAt: -1 }).lean()
}

export const getTemplate = findTemplateById

export const createTemplate = async data => {
  return EmailTemplate.create(data)
}

export const updateTemplate = async (templateId, data) => {
  const template = await findTemplateById(templateId)
  template.set(data)
  return template.save()
}

export const deleteTemplate = async templateId => {
  const template = await findTemplateById(templateId)
  await template.deleteOne()
}

export const uploadTemplateImage = async file => {
  const { url } = await uploadToCloudinary(file.buffer, 'markethub/newsletter')
  return { url }
}

/** Sends rendered HTML to the logged-in admin's email */
export const sendTestEmail = async ({ templateId, userId }) => {
  const template = await findTemplateById(templateId)
  const admin = await User.findById(userId).select('email').lean()

  if (!admin?.email) {
    throw new ApiError(404, 'Your account has no email address')
  }

  const result = await deliverEmail([admin.email], {
    subject: `[Test] ${template.subject}`,
    ...renderEmail(template)
  })

  if (result.failed) {
    throw new ApiError(502, 'The test email could not be delivered')
  }

  return { email: admin.email }
}

/**
 * Sends to an explicit email list, or to all newsletter subscribers when emails is omitted.
 */
export const sendTemplate = async (templateId, emails) => {
  const template = await findTemplateById(templateId)
  const recipients = emails ? [...new Set(emails)] : await getSubscriberEmails()
  const result = await deliverEmail(recipients, {
    subject: template.subject,
    ...renderEmail(template)
  })

  if (result.sent) {
    template.lastSentAt = new Date()
    await template.save({ timestamps: false })
  }

  return result
}