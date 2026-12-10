import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  createNewsletterSignup,
  getAllNewsletterSignups
} from './newsletter.service.js'

export const createNewsletterSignupController = asyncHandler(async (req, res) => {
  const signup = await createNewsletterSignup(req.validated.body.email)
  return sendResponse(req, res, 201, 'Newsletter signup received', signup)
})

export const getAllNewsletterSignupsController = asyncHandler(async (req, res) => {
  const signups = await getAllNewsletterSignups()
  return sendResponse(req, res, 200, 'Newsletter signups fetched successfully', signups)
})
