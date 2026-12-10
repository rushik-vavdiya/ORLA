import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import { getAdminDashboardStats } from './admin.service.js'

export const getDashboardStatsController = asyncHandler(async (req, res) => {
  const stats = await getAdminDashboardStats(req.validated.query)
  return sendResponse(req, res, 200, 'Admin dashboard statistics fetched successfully', stats)
})
