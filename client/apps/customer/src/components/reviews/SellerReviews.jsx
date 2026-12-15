import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  createSellerReview,
  deleteSellerReview,
  getMySellerReview,
  getSellerReviews,
  updateSellerReview
} from '@shared/api/sellerReviews.api.js'

const summarizeReviews = reviews => {
  const reviewCount = reviews.length
  const ratingTotal = reviews.reduce((total, review) => total + review.rating, 0)

  return {
    reviewCount,
    averageRating: reviewCount
      ? Number((ratingTotal / reviewCount).toFixed(1))
      : 0
  }
}

const SellerReviews = ({ sellerId, storeName }) => {
  const user = useSelector(state => state.auth.user)
  const userId = String(user?._id ?? user?.id ?? '')
  const [reviews, setReviews] = useState([])
  const [summary, setSummary] = useState({ averageRating: 0, reviewCount: 0 })
  const [myReview, setMyReview] = useState(null)
  const [myReviewOwner, setMyReviewOwner] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [rating, setRating] = useState('5')
  const [headline, setHeadline] = useState('')
  const [comment, setComment] = useState('')
  const [formError, setFormError] = useState('')
  const activeMyReview = myReviewOwner === userId ? myReview : null

  useEffect(() => {
    let active = true

    getSellerReviews(sellerId)
      .then(response => {
        if (!active) return
        setReviews(response.data.data.reviews)
        setSummary(response.data.data.summary)
        setError('')
      })
      .catch(requestError => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              'Unable to load store reviews.'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    if (userId) {
      getMySellerReview(sellerId)
        .then(response => {
          if (!active) return
          setMyReview(response.data.data.review)
          setMyReviewOwner(userId)
        })
        .catch(requestError => {
          if (active) {
            setFormError(
              requestError.response?.data?.message ||
                'Unable to load your review.'
            )
          }
        })
    }

    return () => {
      active = false
    }
  }, [sellerId, userId])

  const openForm = () => {
    setRating(String(activeMyReview?.rating ?? 5))
    setHeadline(activeMyReview?.headline || '')
    setComment(activeMyReview?.comment || '')
    setFormError('')
    setFormOpen(true)
  }

  const updateReviewList = nextReviews => {
    setReviews(nextReviews)
    setSummary(summarizeReviews(nextReviews))
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setSaving(true)
    setFormError('')

    try {
      const reviewData = {
        rating: Number(rating),
        headline: headline.trim(),
        comment: comment.trim()
      }
      const response = activeMyReview
        ? await updateSellerReview(activeMyReview._id, reviewData)
        : await createSellerReview({ sellerId, ...reviewData })
      const savedReview = response.data.data.review
      const nextReviews = [
        savedReview,
        ...reviews.filter(review => review._id !== savedReview._id)
      ].sort((first, second) =>
        new Date(second.createdAt) - new Date(first.createdAt)
      )

      updateReviewList(nextReviews)
      setMyReview(savedReview)
      setMyReviewOwner(userId)
      setFormOpen(false)
    } catch (requestError) {
      setFormError(
        requestError.response?.data?.message ||
          'Unable to save your store review.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!activeMyReview) return

    setSaving(true)
    setFormError('')
    try {
      await deleteSellerReview(activeMyReview._id)
      updateReviewList(
        reviews.filter(review => review._id !== activeMyReview._id)
      )
      setMyReview(null)
      setMyReviewOwner(userId)
      setFormOpen(false)
    } catch (requestError) {
      setFormError(
        requestError.response?.data?.message ||
          'Unable to delete your store review.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      id='store-reviews'
      aria-labelledby='store-reviews-heading'
      className='mt-16 border-t border-line pt-12'
    >
      <header className='flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6'>
        <div>
          <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
            Shopper feedback
          </p>
          <h2
            id='store-reviews-heading'
            className='mt-2 font-display text-[clamp(28px,3vw,40px)] font-semibold tracking-[-0.04em]'
          >
            Reviews for {storeName}
          </h2>
          <p className='mt-2 text-sm text-ink-soft'>
            {summary.reviewCount
              ? `${summary.averageRating.toFixed(1)} out of 5 · ${summary.reviewCount} ${
                  summary.reviewCount === 1 ? 'review' : 'reviews'
                }`
              : 'No store reviews yet'}
          </p>
        </div>
        {user ? (
          <button
            type='button'
            onClick={openForm}
            className='inline-flex min-h-11 items-center border border-ink px-5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-ivory'
          >
            {activeMyReview ? 'Edit your review' : 'Write a review'}
          </button>
        ) : (
          <p className='text-sm text-ink-soft'>
            <Link
              to='/login'
              className='font-semibold text-ink underline underline-offset-4 hover:text-clay'
            >
              Sign in
            </Link>{' '}
            to review this store.
          </p>
        )}
      </header>

      {formError && !formOpen && (
        <p role='alert' className='mt-4 text-sm text-bad'>{formError}</p>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className='mt-6 grid gap-4 border border-line bg-white p-5 sm:grid-cols-2 sm:p-6'
        >
          <label className='grid gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-ink-soft'>
            Rating
            <select
              value={rating}
              onChange={event => setRating(event.target.value)}
              className='min-h-11 border border-line bg-ivory px-3 text-sm font-normal normal-case tracking-normal text-ink'
            >
              {[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5].map(value => (
                <option key={value} value={value}>{value} / 5</option>
              ))}
            </select>
          </label>
          <label className='grid gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-ink-soft'>
            Headline (optional)
            <input
              value={headline}
              onChange={event => setHeadline(event.target.value)}
              maxLength={100}
              className='min-h-11 border border-line bg-ivory px-3 text-sm font-normal normal-case tracking-normal text-ink'
            />
          </label>
          <label className='grid gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-ink-soft sm:col-span-2'>
            Your review
            <textarea
              value={comment}
              onChange={event => setComment(event.target.value)}
              maxLength={1000}
              rows={4}
              required
              className='border border-line bg-ivory px-3 py-3 text-sm font-normal normal-case tracking-normal text-ink'
            />
          </label>
          {formError && (
            <p role='alert' className='text-sm text-bad sm:col-span-2'>
              {formError}
            </p>
          )}
          <div className='flex flex-wrap gap-3 sm:col-span-2'>
            <button
              type='submit'
              disabled={saving}
              className='min-h-11 bg-ink px-5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ivory hover:bg-clay disabled:opacity-50'
            >
              {saving ? 'Saving…' : activeMyReview ? 'Save review' : 'Submit review'}
            </button>
            {activeMyReview && (
              <button
                type='button'
                onClick={handleDelete}
                disabled={saving}
                className='min-h-11 border border-line px-5 text-[10px] font-semibold uppercase tracking-[0.12em] text-bad hover:border-bad disabled:opacity-50'
              >
                Delete review
              </button>
            )}
            <button
              type='button'
              onClick={() => setFormOpen(false)}
              disabled={saving}
              className='min-h-11 px-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft hover:text-ink'
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p role='status' className='py-10 text-center text-sm text-ink-soft'>
          Loading store reviews…
        </p>
      ) : error ? (
        <p role='alert' className='py-10 text-center text-sm text-bad'>{error}</p>
      ) : reviews.length === 0 ? (
        <p className='mt-6 border border-dashed border-line bg-white py-12 text-center text-sm text-ink-soft'>
          Be the first to share your experience with this store.
        </p>
      ) : (
        <ul className='mt-6 grid gap-4 md:grid-cols-2'>
          {reviews.map(review => (
            <li key={review._id} className='border border-line bg-white p-5'>
              <div className='flex items-center justify-between gap-3'>
                <p className='text-sm font-semibold'>
                  {review.headline || `${review.rating} out of 5 stars`}
                </p>
                <span
                  aria-label={`${review.rating} out of 5 stars`}
                  className='shrink-0 text-sm text-clay'
                >
                  {review.rating} / 5 ★
                </span>
              </div>
              <p className='mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft'>
                {review.comment}
              </p>
              <div className='mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-ink-soft'>
                <span>{review.userId?.name || 'Customer'}</span>
                <time dateTime={review.createdAt}>
                  {new Date(review.createdAt).toLocaleDateString()}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default SellerReviews
