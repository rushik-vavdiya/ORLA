import { Api } from './client.js'

export const applyForSeller = sellerData =>
  Api.post('/sellers/apply', sellerData)

export const getMySellerProfile = () =>
  Api.get('/sellers/me')

export const followSeller = sellerId =>
  Api.post(`/sellers/${sellerId}/follow`)

export const unfollowSeller = sellerId =>
  Api.delete(`/sellers/${sellerId}/follow`)

export const getFollowedStores = () =>
  Api.get('/sellers/following')

export const getSellers = (params = {}) =>
  Api.get('/sellers/admin', { params })

export const approveSeller = sellerId =>
  Api.patch(`/sellers/admin/${sellerId}/approve`)

export const getSellerById = sellerId =>
  Api.get(`/sellers/admin/${sellerId}`)

export const rejectSeller = (sellerId, reason) =>
  Api.patch(`/sellers/admin/${sellerId}/reject`, { reason })

export const suspendSeller = sellerId =>
  Api.patch(`/sellers/admin/${sellerId}/suspend`)

export const getSellerDashboardStats = () =>
  Api.get('/sellers/admin/dashboard')

export const getMySellerDashboard = () =>
  Api.get('/sellers/dashboard')

export const getMySellerFollowers = (params = {}) =>
  Api.get('/sellers/followers', { params })
