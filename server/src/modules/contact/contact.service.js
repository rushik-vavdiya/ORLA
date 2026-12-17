import { ApiError } from '../../utils/ApiError.js'
import { deliverEmail } from '../newsletter/newsletter.service.js'
import Contact from './contact.model.js'

/** Plain-text reply with the visitor's original message quoted with ">" lines */
const formatQuotedReply = (userName, originalMessage, replyMessage) => {
  const quotedLines = originalMessage.split('\n').map(line => `> ${line}`)

  return `${replyMessage}\n\n---\n${userName} wrote:\n${quotedLines.join('\n')}`
}

export const createContact = async contactData => {
  return Contact.create(contactData)
}

export const getAllContacts = async () => {
  return Contact.find().sort({ createdAt: -1 }).lean()
}

/**
 * Sends the admin's reply by email (via nodemailer in newsletter.service).
 * Each message can only be answered once (repliedAt guard).
 */
export const replyToContact = async (contactId, { subject, message }) => {
  const contact = await Contact.findById(contactId)

  if (!contact) {
    throw new ApiError(404, 'Contact message not found')
  }

  if (contact.repliedAt) {
    throw new ApiError(409, 'This message has already been answered')
  }

  const text = formatQuotedReply(contact.name, contact.message, message)
  const result = await deliverEmail([contact.email], { subject, text })

  if (result.failed) {
    throw new ApiError(502, 'The reply could not be delivered')
  }

  contact.repliedAt = new Date()
  await contact.save({ validateModifiedOnly: true })

  return contact
}

export const countUnanswered = () => {
  return Contact.countDocuments({ repliedAt: null })
}