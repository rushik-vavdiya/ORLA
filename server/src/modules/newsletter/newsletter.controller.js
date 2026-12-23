import { asyncHandler } from '../../utils/asyncHandler.js'
import { crmNewsletter } from '../crm/crm.service.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  createNewsletterSignup,
  getAllNewsletterSignups
} from './newsletter.service.js'

/** POST /api/v1/newsletter */
export const createNewsletterSignupController = asyncHandler(async (req, res) => {
  const signup = await createNewsletterSignup(req.validated.body.email)
  crmNewsletter(req.validated.body.email)
  return sendResponse(req, res, 201, 'Newsletter signup received', signup)
})

/** GET /api/v1/newsletter — admin list */
export const getAllNewsletterSignupsController = asyncHandler(async (req, res) => {
  const signups = await getAllNewsletterSignups()
  return sendResponse(req, res, 200, 'Newsletter signups fetched successfully', signups)
})