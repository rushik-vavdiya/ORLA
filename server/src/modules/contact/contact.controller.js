import { asyncHandler } from '../../utils/asyncHandler.js'
import { crmContactForm } from '../crm/crm.service.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  countUnanswered,
  createContact,
  getAllContacts,
  replyToContact
} from './contact.service.js'

/** POST /api/v1/contacts — public contact form */
export const createContactController = asyncHandler(async (req, res) => {
  const contact = await createContact(req.validated.body)
  crmContactForm({ ...req.validated.body, _id: contact?._id })
  return sendResponse(req, res, 201, 'Your message was sent successfully', contact)
})

/** GET /api/v1/contacts — all messages, newest first */
export const getAllContactsController = asyncHandler(async (req, res) => {
  const contacts = await getAllContacts()
  return sendResponse(req, res, 200, 'Contact messages fetched successfully', contacts)
})

/** POST /api/v1/contacts/:contactId/reply — email the visitor and mark repliedAt */
export const replyContactController = asyncHandler(async (req, res) => {
  const contact = await replyToContact(req.validated.params.contactId, req.validated.body)
  return sendResponse(req, res, 200, `Reply sent to ${contact.email}`, contact)
})

/** GET /api/v1/contacts/unanswered-count — badge for admin inbox */
export const unansweredCountController = asyncHandler(async (req, res) => {
  const count = await countUnanswered()
  return sendResponse(req, res, 200, 'Count fetched successfully', { count })
})