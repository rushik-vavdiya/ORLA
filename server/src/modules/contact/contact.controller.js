import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  countUnanswered,
  createContact,
  getAllContacts,
  replyToContact
} from './contact.service.js'

export const createContactController = asyncHandler(async (req, res) => {
  const contact = await createContact(req.validated.body)
  return sendResponse(req, res, 201, 'Your message was sent successfully', contact)
})

export const getAllContactsController = asyncHandler(async (req, res) => {
  const contacts = await getAllContacts()
  return sendResponse(req, res, 200, 'Contact messages fetched successfully', contacts)
})

export const replyContactController = asyncHandler(async (req, res) => {
  const contact = await replyToContact(req.validated.params.contactId, req.validated.body)
  return sendResponse(req, res, 200, `Reply sent to ${contact.email}`, contact)
})

export const unansweredCountController = asyncHandler(async (req, res) => {
  const count = await countUnanswered()
  return sendResponse(req, res, 200, 'Count fetched successfully', { count })
})
