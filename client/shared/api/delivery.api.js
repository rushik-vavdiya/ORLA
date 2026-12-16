import { Api } from './client.js'

export const applyForDelivery = data => Api.post('/delivery/apply', data)

export const getMyDeliveryProfile = () => Api.get('/delivery/me')

export const getDeliveryWorkspace = () => Api.get('/delivery/workspace')

export const getDeliveryPartners = (params = {}) =>
  Api.get('/delivery/admin', { params })

export const getDeliveryPartnerById = deliveryId =>
  Api.get(`/delivery/admin/${deliveryId}`)

export const getDeliveryStats = () => Api.get('/delivery/admin/stats')

export const approveDelivery = deliveryId =>
  Api.patch(`/delivery/admin/${deliveryId}/approve`)

export const rejectDelivery = (deliveryId, reason) =>
  Api.patch(`/delivery/admin/${deliveryId}/reject`, { reason })

export const suspendDelivery = deliveryId =>
  Api.patch(`/delivery/admin/${deliveryId}/suspend`)

export const getAvailableAssignments = () =>
  Api.get('/delivery/assignments/available')

export const getMyAssignments = (params = {}) =>
  Api.get('/delivery/assignments/mine', { params })

export const getAssignmentById = assignmentId =>
  Api.get(`/delivery/assignments/${assignmentId}`)

export const acceptAssignment = assignmentId =>
  Api.post(`/delivery/assignments/${assignmentId}/accept`)
