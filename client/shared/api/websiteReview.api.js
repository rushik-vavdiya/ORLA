import { Api, multipartConfig } from './client.js'

export const getReviews = () => Api.get('/reviews')

export const getMyReviews = () => Api.get('/reviews/mine')

export const createReview = reviewData =>
  Api.post('/reviews', reviewData, multipartConfig)

// Also send removeMedia (public ids of files to delete) to take files off
export const updateReview = (id, reviewData) =>
  Api.patch(`/reviews/${id}`, reviewData, multipartConfig)

export const deleteReview = id => Api.delete(`/reviews/${id}`)


export const getAdminReviews = () => Api.get('/reviews/admin')

export const setReviewVisibility = (id, isHidden) =>
  Api.patch(`/reviews/admin/${id}/visibility`, { isHidden })
