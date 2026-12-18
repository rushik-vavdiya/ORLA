import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import { listCityAreas } from './location.service.js'

/** GET /api/v1/locations/areas — city localities with PIN */
export const listCityAreasController = asyncHandler(async (req, res) => {
  const list = await listCityAreas(req.validated.query)
  return sendResponse(req, res, 200, 'Area suggestions fetched', list)
})
