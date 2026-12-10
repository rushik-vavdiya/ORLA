import { Api } from '../../../app/api.js'

export const getProductReviews = productId =>
  Api.get(`/product-reviews/product/${productId}`)

export const getUserProductReviews = () =>
  Api.get('/product-reviews/user')

export const getProductReviewById = id =>
  Api.get(`/product-reviews/${id}`)

export const createProductReview = reviewData =>
  Api.post('/product-reviews', reviewData)

export const updateProductReview = (id, reviewData) =>
  Api.patch(`/product-reviews/${id}`, reviewData)

export const deleteProductReview = id =>
  Api.delete(`/product-reviews/${id}`)
