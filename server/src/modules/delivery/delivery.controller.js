import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  applyForDelivery,
  approveDelivery,
  getDeliveryById,
  getDeliveryByUserId,
  getDeliveryDashboardStats,
  getDeliveryPartners,
  rejectDelivery,
  suspendDelivery
} from './delivery.service.js'
import {
  acceptAssignment,
  getAssignmentForPartner,
  listAvailableAssignments,
  listMyAssignments
} from './assignment.service.js'

export const apply = asyncHandler(async (req, res) => {
  const delivery = await applyForDelivery({
    userId: req.auth.userId,
    ...req.validated.body
  })

  sendResponse(req, res, 201, 'Delivery application submitted successfully', {
    delivery
  })
})

export const getMyDeliveryProfile = asyncHandler(async (req, res) => {
  const delivery = await getDeliveryByUserId(req.auth.userId)

  sendResponse(req, res, 200, 'Delivery profile retrieved successfully', {
    delivery: delivery || null
  })
})

export const getDeliveryPartnersController = asyncHandler(async (req, res) => {
  const result = await getDeliveryPartners(req.validated.query)

  sendResponse(req, res, 200, 'Delivery partners retrieved successfully', result)
})

export const getDeliveryByIdController = asyncHandler(async (req, res) => {
  const delivery = await getDeliveryById(req.validated.params.deliveryId)

  sendResponse(req, res, 200, 'Delivery application retrieved successfully', {
    delivery
  })
})

export const approve = asyncHandler(async (req, res) => {
  const delivery = await approveDelivery(req.validated.params.deliveryId)

  sendResponse(req, res, 200, 'Delivery partner approved successfully', {
    delivery
  })
})

export const reject = asyncHandler(async (req, res) => {
  const delivery = await rejectDelivery(
    req.validated.params.deliveryId,
    req.validated.body.reason
  )

  sendResponse(req, res, 200, 'Delivery application rejected', { delivery })
})

export const suspend = asyncHandler(async (req, res) => {
  const delivery = await suspendDelivery(req.validated.params.deliveryId)

  sendResponse(req, res, 200, 'Delivery partner suspended', { delivery })
})

export const getDeliveryStatsController = asyncHandler(async (req, res) => {
  const stats = await getDeliveryDashboardStats()

  sendResponse(req, res, 200, 'Delivery stats retrieved successfully', stats)
})

export const getDeliveryWorkspace = asyncHandler(async (req, res) => {
  sendResponse(req, res, 200, 'Delivery workspace access granted', {
    delivery: {
      id: req.deliveryPartner._id,
      fullName: req.deliveryPartner.fullName,
      phone: req.deliveryPartner.phone,
      city: req.deliveryPartner.city,
      vehicleType: req.deliveryPartner.vehicleType,
      approvalStatus: req.deliveryPartner.approvalStatus
    }
  })
})

export const listAvailableAssignmentsController = asyncHandler(async (req, res) => {
  const assignments = await listAvailableAssignments(req.deliveryPartner)

  sendResponse(req, res, 200, 'Available assignments fetched', { assignments })
})

export const listMyAssignmentsController = asyncHandler(async (req, res) => {
  const assignments = await listMyAssignments(req.deliveryPartner, req.validated.query)

  sendResponse(req, res, 200, 'Your assignments fetched', { assignments })
})

export const getAssignmentController = asyncHandler(async (req, res) => {
  const assignment = await getAssignmentForPartner(
    req.deliveryPartner,
    req.validated.params.assignmentId
  )

  sendResponse(req, res, 200, 'Assignment fetched', { assignment })
})

export const acceptAssignmentController = asyncHandler(async (req, res) => {
  const assignment = await acceptAssignment(
    req.deliveryPartner,
    req.validated.params.assignmentId
  )

  sendResponse(req, res, 200, 'Assignment accepted', { assignment })
})
