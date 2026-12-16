import { Api } from './client.js'

export const getSellerReviews = sellerId =>
  Api.get(`/seller-reviews/store/${sellerId}`)

export const getMySellerReview = sellerId =>
  Api.get(`/seller-reviews/mine/${sellerId}`)

export const createSellerReview = review =>
  Api.post('/seller-reviews', review)

export const updateSellerReview = (reviewId, review) =>
  Api.patch(`/seller-reviews/${reviewId}`, review)

export const deleteSellerReview = reviewId =>
  Api.delete(`/seller-reviews/${reviewId}`)

export const getManagedSellerReviews = (params = {}) =>
  Api.get('/seller-reviews/manage', { params })

export const setManagedSellerReviewVisibility = (reviewId, isHidden) =>
  Api.patch(`/seller-reviews/manage/${reviewId}/visibility`, { isHidden })
