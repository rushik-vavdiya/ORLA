import { Api, multipartConfig } from './client.js'

export const getProductReviews = productId =>
  Api.get(`/product-reviews/product/${productId}`)

export const createProductReview = reviewData =>
  Api.post('/product-reviews', reviewData, multipartConfig)

// Also send removeMedia (public ids of files to delete) to take files off
export const updateProductReview = (id, reviewData) =>
  Api.patch(`/product-reviews/${id}`, reviewData, multipartConfig)

export const deleteProductReview = id =>
  Api.delete(`/product-reviews/${id}`)

export const getManagedProductReviews = (params = {}) =>
  Api.get('/product-reviews/seller/manage', { params })

export const setManagedProductReviewVisibility = (id, isHidden) =>
  Api.patch(`/product-reviews/seller/manage/${id}/visibility`, { isHidden })
