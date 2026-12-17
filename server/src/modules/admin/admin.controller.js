import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import { getAdminDashboardStats } from './admin.service.js'

/** GET /api/v1/admin/dashboard — counts + order charts for a date range */
export const getDashboardStatsController = asyncHandler(async (req, res) => {
  const stats = await getAdminDashboardStats(req.validated.query)
  return sendResponse(req, res, 200, 'Admin dashboard statistics fetched successfully', stats)
})