import { ApiError } from '../../utils/ApiError.js'
import User from '../user/user.model.js'
import { uploadToCloudinary } from '../upload/upload.service.js'
import EmailTemplate from './email-template.model.js'
import { renderEmail } from './email-template.render.js'
import { deliverEmail, getSubscriberEmails } from './newsletter.service.js'

// Loads an email template by id or throws
const findTemplateById = async templateId => {
  const template = await EmailTemplate.findById(templateId)

  if (!template) {
    throw new ApiError(404, 'Email template not found')
  }

  return template
}

// Lists all newsletter templates, most recently updated first
export const getTemplates = async () => {
  const templates = await EmailTemplate.find().sort({ updatedAt: -1 }).lean()

  return templates
}

// Loads one template document (used by controllers)
export const getTemplate = findTemplateById

// Creates a new email template
export const createTemplate = async data => {
  return EmailTemplate.create(data)
}

// Updates template fields in place
export const updateTemplate = async (templateId, data) => {
  const template = await findTemplateById(templateId)

  template.set(data)

  return template.save()
}

// Deletes a template record (Cloudinary images for sent mail are left as-is)
export const deleteTemplate = async templateId => {
  const template = await findTemplateById(templateId)

  await template.deleteOne()
}

// Uploads an image for use inside a template body
export const uploadTemplateImage = async file => {
  const { url } = await uploadToCloudinary(file.buffer, 'markethub/newsletter')

  return { url }
}

// Sends the template to the admin who asked, to check it in a real inbox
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

// Sends a template to chosen addresses or to all subscribers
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