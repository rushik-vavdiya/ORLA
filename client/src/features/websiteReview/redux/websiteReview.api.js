import { Api } from '../../../app/api.js'

export const getReviews = () => Api.get('/reviews')

export const getReviewById = id => Api.get(`/reviews/${id}`)

export const createReview = reviewData => Api.post('/reviews', reviewData)

export const updateReview = (id, reviewData) =>
  Api.patch(`/reviews/${id}`, reviewData)

export const deleteReview = id => Api.delete(`/reviews/${id}`)


export const getAdminReviews = () => Api.get('/reviews/admin')

export const setReviewVisibility = (id, isHidden) =>
  Api.patch(`/reviews/admin/${id}/visibility`, { isHidden })
