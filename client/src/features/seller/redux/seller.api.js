import { Api } from '../../../app/api.js'

export const applyForSeller = sellerData =>
  Api.post('/sellers/apply', sellerData)

export const getMySellerProfile = () =>
  Api.get('/sellers/me')

export const getSellerWorkspace = () =>
  Api.get('/sellers/workspace')

export const getSellers = (params = {}) =>
  Api.get('/sellers/admin', { params })

export const getPendingSellers = () =>
  Api.get('/sellers/admin/pending')

export const approveSeller = sellerId =>
  Api.patch(`/sellers/admin/${sellerId}/approve`)

export const rejectSeller = sellerId =>
  Api.patch(`/sellers/admin/${sellerId}/reject`)

export const suspendSeller = sellerId =>
  Api.patch(`/sellers/admin/${sellerId}/suspend`)

export const getSellerDashboardStats = () =>
  Api.get('/sellers/admin/dashboard')

export const updateSellerLogo = file => {
  const formData = new FormData()
  formData.append('logo', file)

  return Api.patch('/sellers/logo', formData)
}

export const updateSellerProfileImage = file => {
  const formData = new FormData()
  formData.append('profileImage', file)

  return Api.patch('/sellers/profile-image', formData)
}