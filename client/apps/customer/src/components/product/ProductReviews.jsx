import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  createProductReviewThunk,
  deleteProductReviewThunk,
  getProductReviewsThunk,
  updateProductReviewThunk
} from '@shared/redux/thunks/productReviews.thunk.js'
import { buildReviewFormData, emptyMedia } from '@shared/utils/reviewForm.js'
import Avatar from '../common/Avatar.jsx'
import ReviewMedia from '../reviews/ReviewMedia.jsx'
import ReviewMediaPicker from '../reviews/ReviewMediaPicker.jsx'
import { Skeleton } from '../common/Skeleton.jsx'
import { onEnterViewport } from '../../utils/viewport.js'

// How many reviews show before "Show all"
const FIRST_COUNT = 4

// One star, filled 0 (empty), 0.5 (half) or 1 (full).
// A grey star sits underneath; a clay star on top is cut to the fill width.
function Star({ fill, size = 'text-sm' }) {
  return (
    <span className={`relative inline-block leading-none ${size}`}>
      <span className='text-line'>★</span>
      <span
        className='absolute left-0 top-0 overflow-hidden text-clay'
        style={{ width: fill * 100 + '%' }}
      >
        ★
      </span>
    </span>
  )
}

// How full star number `index` (1–5) is for a rating, e.g. 3.5 -> star 4 is half
function getStarFill(rating, index) {
  if (rating >= index) return 1
  if (rating >= index - 0.5) return 0.5
  return 0
}

// Five stars showing a rating like 4.5
function Stars({ rating, size }) {
  return (
    <span className='inline-flex gap-0.5' aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(index => (
        <Star key={index} fill={getStarFill(rating, index)} size={size} />
      ))}
    </span>
  )
}

// Clickable stars. Each star has two halves:
// click the left half for a half star, the right half for a full star.
function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value

  return (
    <div className='flex items-center gap-3'>
      <div className='inline-flex gap-1' onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map(index => (
          <span key={index} className='relative inline-block'>
            <Star fill={getStarFill(shown, index)} size='text-3xl' />
            <button
              type='button'
              aria-label={`${index - 0.5} stars`}
              onMouseEnter={() => setHover(index - 0.5)}
              onClick={() => onChange(index - 0.5)}
              className='absolute left-0 top-0 h-full w-1/2 cursor-pointer'
            />
            <button
              type='button'
              aria-label={`${index} stars`}
              onMouseEnter={() => setHover(index)}
              onClick={() => onChange(index)}
              className='absolute right-0 top-0 h-full w-1/2 cursor-pointer'
            />
          </span>
        ))}
      </div>
      <span className='text-sm tabular-nums text-ink-soft'>{shown} / 5</span>
    </div>
  )
}

// "Amira Khan" -> "Amira K."
function getShortName(name) {
  const parts = (name || 'Customer').trim().split(' ')
  if (parts.length === 1) return parts[0]
  return parts[0] + ' ' + parts[parts.length - 1][0] + '.'
}

// Date -> "2 weeks ago"
function timeAgo(date) {
  const days = Math.floor((Date.now() - new Date(date)) / (1000 * 60 * 60 * 24))
  if (days < 1) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return days + ' days ago'
  if (days < 30) {
    const weeks = Math.floor(days / 7)
    return weeks === 1 ? '1 week ago' : weeks + ' weeks ago'
  }
  if (days < 365) {
    const months = Math.floor(days / 30)
    return months === 1 ? '1 month ago' : months + ' months ago'
  }
  const years = Math.floor(days / 365)
  return years === 1 ? '1 year ago' : years + ' years ago'
}

function ProductReviews({ productId }) {
  const dispatch = useDispatch()
  const {
    productReviews,
    selectedProductId,
    fetchedProductId,
    loading,
    error
  } = useSelector(state => state.productReviews)
  const { user } = useSelector(state => state.auth)

  const [showAll, setShowAll] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [rating, setRating] = useState(5)
  const [headline, setHeadline] = useState('')
  const [comment, setComment] = useState('')
  const [formError, setFormError] = useState('')
  const [media, setMedia] = useState(emptyMedia)
  const [editing, setEditing] = useState(null) // the review being edited, or null for a new one
  const [confirmId, setConfirmId] = useState(null)
  const sectionRef = useRef(null)
  const [shouldLoad, setShouldLoad] = useState(
    () => String(fetchedProductId) === String(productId)
  )
  const userId = user?._id ?? user?.id

  // While the popup is open: Escape closes it and the page behind can't scroll
  useEffect(() => {
    if (!showForm) return

    function closeOnEscape(event) {
      if (event.key === 'Escape') setShowForm(false)
    }

    document.addEventListener('keydown', closeOnEscape)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      document.body.style.overflow = ''
    }
  }, [showForm])

  // Fetch once the reviews section is near the viewport
  useEffect(() => {
    if (shouldLoad) return undefined
    const element = sectionRef.current
    if (!element) return undefined

    return onEnterViewport(element, () => setShouldLoad(true), {
      rootMargin: '240px 0px'
    })
  }, [shouldLoad])

  useEffect(() => {
    if (!shouldLoad || !productId) return
    dispatch(getProductReviewsThunk(productId))
  }, [dispatch, productId, shouldLoad])

  // Only use reviews that belong to this product
  const reviews = selectedProductId === productId ? productReviews : []
  const totalReviews = reviews.length
  const showReviewSkeleton =
    shouldLoad && loading && totalReviews === 0 && !error

  // Average rating, e.g. 4.8
  let ratingSum = 0
  for (const review of reviews) {
    ratingSum = ratingSum + review.rating
  }
  const average = totalReviews > 0 ? (ratingSum / totalReviews).toFixed(1) : '0.0'

  // Percent of reviews for each star (5 down to 1)
  // A half rating counts in the row below it (4.5 -> 4 stars, 0.5 -> 1 star)
  const starRows = [5, 4, 3, 2, 1].map(star => {
    const count = reviews.filter(
      review => Math.max(1, Math.floor(review.rating)) === star
    ).length
    const percent = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0
    return { star, percent }
  })

  const visibleReviews = showAll ? reviews : reviews.slice(0, FIRST_COUNT)

  const resetForm = () => {
    setRating(5)
    setHeadline('')
    setComment('')
    setMedia(emptyMedia)
    setEditing(null)
    setFormError('')
  }

  const openNewForm = () => {
    resetForm()
    setShowForm(true)
  }

  const openEditForm = review => {
    setEditing(review)
    setRating(review.rating)
    setHeadline(review.headline || '')
    setComment(review.comment || '')
    setMedia(emptyMedia)
    setFormError('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    resetForm()
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setFormError('')

    try {
      if (editing) {
        await dispatch(
          updateProductReviewThunk({
            id: editing._id,
            reviewData: buildReviewFormData(
              { rating, headline: headline.trim() || undefined, comment: comment.trim() || undefined },
              media
            )
          })
        ).unwrap()
      } else {
        await dispatch(
          createProductReviewThunk(
            buildReviewFormData(
              { productId, rating, headline: headline.trim() || undefined, comment: comment.trim() || undefined },
              media
            )
          )
        ).unwrap()
      }

      closeForm()
    } catch (submitError) {
      setFormError(typeof submitError === 'string' ? submitError : 'Unable to save your review.')
    }
  }

  const handleDelete = async id => {
    try {
      await dispatch(deleteProductReviewThunk(id)).unwrap()
    } catch {
      // The slice keeps the error, it shows above the list
    } finally {
      setConfirmId(null)
    }
  }

  const inputClass =
    'w-full border border-line bg-ivory px-3.5 py-3 text-sm outline-none transition-colors focus:border-ink focus:bg-white'

  return (
    <section
      ref={sectionRef}
      aria-labelledby='reviews-title'
      className='mt-20 border-t border-line pt-16'
    >
      <div className='grid gap-10 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-24'>
        {/* ---------- Left: summary ---------- */}
        <div>
          <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
            Customer feedback
          </p>
          <h2
            id='reviews-title'
            className='mt-4 font-display text-[clamp(36px,4vw,56px)] font-semibold leading-none tracking-[-0.045em]'
          >
            Reviews
          </h2>

          <div className='mt-6 flex items-center gap-4 border-b border-line pb-6'>
            <p className='font-display text-[64px] font-semibold leading-none tracking-[-0.05em]'>
              {average}
            </p>
            <div>
              <Stars rating={Math.round(Number(average) * 2) / 2} size='text-base' />
              <p className='mt-1 text-sm text-ink-soft'>
                Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
              </p>
            </div>
          </div>

          <ul className='mt-6 space-y-3'>
            {starRows.map(row => (
              <li key={row.star} className='flex items-center gap-4 text-xs text-ink-soft'>
                <span className='w-8'>{row.star} ★</span>
                <span className='h-[3px] flex-1 bg-line'>
                  <span className='block h-full bg-ink' style={{ width: row.percent + '%' }} />
                </span>
                <span className='w-9 text-right tabular-nums'>{row.percent}%</span>
              </li>
            ))}
          </ul>

          {user ? (
            <button
              type='button'
              onClick={openNewForm}
              className='mt-8 w-full border border-ink px-5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
            >
              Write a review
            </button>
          ) : (
            <p className='mt-8 text-sm text-ink-soft'>
              <Link to='/login' className='text-ink underline underline-offset-4 hover:text-clay'>
                Log in
              </Link>{' '}
              to write a review.
            </p>
          )}
        </div>

        {/* ---------- Right: review cards ---------- */}
        <div>
          {showReviewSkeleton && (
            <div
              role='status'
              aria-label='Loading reviews'
              className='grid min-h-[280px] gap-4 md:grid-cols-2'
            >
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  aria-hidden='true'
                  className='border border-line bg-white p-6'
                >
                  <div className='flex items-center justify-between'>
                    <Skeleton className='h-4 w-24' />
                    <Skeleton className='h-3 w-16' />
                  </div>
                  <Skeleton className='mt-4 h-4 w-3/4' />
                  <Skeleton className='mt-3 h-3 w-full' />
                  <Skeleton className='mt-2 h-3 w-5/6' />
                  <Skeleton className='mt-2 h-3 w-2/3' />
                </div>
              ))}
            </div>
          )}

          {!showReviewSkeleton && error && totalReviews === 0 && (
            <p role='alert' className='py-12 text-center text-sm text-bad'>
              {error}
            </p>
          )}

          {!showReviewSkeleton && !error && shouldLoad && totalReviews === 0 && (
            <div className='border border-dashed border-line bg-white py-16 text-center text-ink-soft'>
              No reviews yet. Be the first to review this piece.
            </div>
          )}

          <div className='grid gap-4 md:grid-cols-2'>
            {visibleReviews.map(review => {
              const name = review.userId?.name || 'Customer'
              return (
                <article key={review._id} className='flex flex-col border border-line bg-white p-6'>
                  <div className='flex items-center justify-between text-xs text-ink-soft'>
                    <Stars rating={review.rating} />
                    <span>{timeAgo(review.createdAt)}</span>
                  </div>

                  <div className='flex-1 pb-6'>
                    {review.headline && (
                      <h3 className='mt-4 font-display text-lg font-semibold tracking-[-0.02em]'>
                        {review.headline}
                      </h3>
                    )}
                    {review.comment && (
                      <p className='mt-2 text-sm leading-6 text-ink-soft'>{review.comment}</p>
                    )}
                    <ReviewMedia media={review.media} className='mt-4' />
                  </div>

                  <div className='flex items-center gap-3 border-t border-line pt-5'>
                    <Avatar
                      src={review.userId?.profileImage?.url}
                      name={name}
                      className='size-10 text-xs !bg-stone !text-ink'
                    />
                    <p className='text-sm font-semibold'>{getShortName(name)}</p>
                    {userId && String(review.userId?._id) === String(userId) && (
                      <div className='ml-auto flex items-center gap-3 text-xs'>
                        {confirmId === review._id ? (
                          <>
                            <button type='button' onClick={() => handleDelete(review._id)} disabled={loading} className='font-semibold text-bad hover:underline disabled:opacity-50'>
                              Delete?
                            </button>
                            <button type='button' onClick={() => setConfirmId(null)} className='text-ink-soft hover:text-ink'>
                              Keep
                            </button>
                          </>
                        ) : (
                          <>
                            <button type='button' onClick={() => openEditForm(review)} className='text-ink-soft hover:text-ink'>
                              Edit
                            </button>
                            <button type='button' onClick={() => setConfirmId(review._id)} className='text-ink-soft hover:text-bad'>
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          {totalReviews > FIRST_COUNT && (
            <button
              type='button'
              onClick={() => setShowAll(!showAll)}
              className='mt-6 w-full border border-ink py-4 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
            >
              {showAll ? 'Show fewer reviews' : `Show all ${totalReviews} reviews`}
            </button>
          )}
        </div>
      </div>

      {/* ---------- Popup: write a review ---------- */}
      {showForm && (
        <div
          className='fixed inset-0 z-[150] flex items-center justify-center bg-ink/45 p-4'
          onClick={closeForm}
        >
          <div
            role='dialog'
            aria-modal='true'
            aria-labelledby='review-popup-title'
            onClick={event => event.stopPropagation()}
            className='max-h-[90vh] w-full max-w-[520px] overflow-y-auto bg-ivory p-6 sm:p-8'
          >
            <div className='mb-6 flex items-center justify-between border-b border-line pb-4'>
              <h3 id='review-popup-title' className='font-display text-2xl font-semibold tracking-[-0.03em]'>
                {editing ? 'Edit your review' : 'Write a review'}
              </h3>
              <button
                type='button'
                onClick={closeForm}
                aria-label='Close'
                className='grid size-10 place-items-center text-xl text-ink-soft hover:text-ink'
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className='space-y-5'>
              <div>
                <span className='mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                  Rating
                </span>
                <StarPicker value={rating} onChange={setRating} />
              </div>
              <label className='block'>
                <span className='mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                  Headline
                </span>
                <input
                  value={headline}
                  onChange={event => setHeadline(event.target.value)}
                  maxLength={100}
                  placeholder='Sum it up in a few words'
                  className={inputClass}
                />
              </label>
              <label className='block'>
                <span className='mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                  Your review
                </span>
                <textarea
                  value={comment}
                  onChange={event => setComment(event.target.value)}
                  maxLength={1000}
                  rows={4}
                  placeholder='How was the fit, fabric and quality?'
                  className={inputClass}
                />
              </label>
              <ReviewMediaPicker existing={editing?.media} value={media} onChange={setMedia} disabled={loading} />
              {formError && (
                <p role='alert' className='text-sm text-bad'>
                  {formError}
                </p>
              )}
              <button
                type='submit'
                disabled={loading}
                className='w-full bg-ink px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:opacity-50'
              >
                {loading ? 'Saving…' : editing ? 'Save changes' : 'Submit review'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

export default ProductReviews
