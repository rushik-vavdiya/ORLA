import { ApiError } from '../../utils/ApiError.js'
import { deliverEmail } from '../newsletter/newsletter.service.js'
import Contact from './contact.model.js'

// Builds a plain-text reply with the original message quoted
const formatQuotedReply = (userName, originalMessage, replyMessage) => {
  const quotedLines = []

  for (const line of originalMessage.split('\n')) {
    quotedLines.push(`> ${line}`)
  }

  const quoted = quotedLines.join('\n')

  return `${replyMessage}\n\n---\n${userName} wrote:\n${quoted}`
}

// Saves a contact form submission
export const createContact = async contactData => {
  const contact = await Contact.create(contactData)

  return contact
}

// Lists all contact messages, newest first
export const getAllContacts = async () => {
  const contacts = await Contact.find().sort({ createdAt: -1 }).lean()

  return contacts
}

// Emails the admin's answer to the sender, with their message quoted below it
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

// Counts messages that still wait for a reply
export const countUnanswered = () => {
  return Contact.countDocuments({ repliedAt: null })
}