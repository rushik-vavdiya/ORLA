import { ApiError } from '../../utils/ApiError.js'
import { deliverEmail } from '../newsletter/newsletter.service.js'
import Contact from './contact.model.js'

export const createContact = async contactData => {
  const contact = await Contact.create(contactData)

  return contact
}

// Newest first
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

  const quoted = contact.message
    .split('\n')
    .map(line => `> ${line}`)
    .join('\n')
  const text = `${message}\n\n---\n${contact.name} wrote:\n${quoted}`

  const result = await deliverEmail([contact.email], { subject, text })

  if (result.failed) {
    throw new ApiError(502, 'The reply could not be delivered')
  }

  contact.repliedAt = new Date()
  await contact.save({ validateModifiedOnly: true })

  return contact
}

// Messages that still wait for a reply
export const countUnanswered = () => Contact.countDocuments({ repliedAt: null })
