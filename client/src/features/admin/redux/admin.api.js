import { Api } from '../../../app/api.js'

export const getAdminUsers = (params = {}) =>
  Api.get('/users/admin', { params })

export const blockAdminUser = userId =>
  Api.patch(`/users/admin/${userId}/block`)

export const unblockAdminUser = userId =>
  Api.patch(`/users/admin/${userId}/unblock`)

export const getAdminDashboardStats = (params = {}) =>
  Api.get('/admin/dashboard', { params })