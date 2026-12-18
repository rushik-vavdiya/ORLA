import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  updateSiteFooter,
  getPublicSiteSettings,
  updateSiteSeo,
  updateSiteTheme,
  uploadSiteLogo
} from './site-settings.service.js'

export const getSiteSettingsController = asyncHandler(async (req, res) => {
  const settings = await getPublicSiteSettings()
  return sendResponse(req, res, 200, 'Site settings fetched successfully', settings)
})

export const updateSiteSettingsController = asyncHandler(async (req, res) => {
  const settings = await updateSiteTheme(req.validated.body.theme)
  return sendResponse(req, res, 200, 'Site theme updated successfully', settings)
})

export const updateSiteSeoController = asyncHandler(async (req, res) => {
  const settings = await updateSiteSeo(req.validated.body.seo)
  return sendResponse(req, res, 200, 'Site SEO settings updated successfully', settings)
})

export const updateSiteFooterController = asyncHandler(async (req, res) => {
  const settings = await updateSiteFooter(req.validated.body.footer)
  return sendResponse(req, res, 200, 'Footer settings updated successfully', settings)
})

export const uploadSiteLogoController = asyncHandler(async (req, res) => {
  const settings = await uploadSiteLogo(req.file)
  return sendResponse(req, res, 200, 'Site logo updated successfully', settings)
})
