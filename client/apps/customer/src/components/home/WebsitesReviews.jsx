import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Skeleton } from '../common/Skeleton.jsx'
import { getReviewsThunk } from '@shared/redux/thunks/websiteReview.thunk.js'
import { resizedImage } from '@shared/utils/image.js'
import { siteImages } from '@shared/assets/cloudImages.js'

const reviewFallbackImage = siteImages['camel-blazer']

const showFallbackImage = event => {
  if (event.currentTarget.dataset.fallbackApplied) return
  event.currentTarget.dataset.fallbackApplied = 'true'
  event.currentTarget.src = reviewFallbackImage
}

const WebsitesReviews = () => {
  const dispatch = useDispatch()
  const { reviews: storedReviews, loading, error } = useSelector(
    state => state.websiteReview
  )
  const reviews = Array.isArray(storedReviews) ? storedReviews : []
  const [reviewIndex, setReviewIndex] = useState(0)
  const [isCardHovered, setIsCardHovered] = useState(false)
  const [isCardVisible, setIsCardVisible] = useState(true)
  const [progressIndex, setProgressIndex] = useState(-1)
  const pendingReviewIndex = useRef(0)
  const transitionTimeout = useRef(null)
  const review = reviews[reviewIndex]
  const reviewMedia = Array.isArray(review?.media) ? review.media : []
  const reviewImages = reviewMedia.filter(item => item.kind === 'image').map(item => item.url)
  const reviewVideo = reviewMedia.find(item => item.kind === 'video')?.url
  const reviewImage = reviewImages[0] || reviewFallbackImage
  const reviewerName = review?.userId?.name || 'ORLA customer'
  const rating = Math.min(5, Math.max(0, Math.round(Number(review?.rating) || 0)))
  const reviewDate = review?.createdAt
    ? new Date(review.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric'
      })
    : 'ORLA community'

  useEffect(() => {
    dispatch(getReviewsThunk())
  }, [dispatch])

  useEffect(() => {
    pendingReviewIndex.current = reviewIndex
  }, [reviewIndex])

  useEffect(() => () => window.clearTimeout(transitionTimeout.current), [])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setProgressIndex(reviewIndex))
    return () => window.cancelAnimationFrame(frame)
  }, [reviewIndex])

  // Fades out, swaps to the review at `index`, then fades back in
  const showReview = useCallback(index => {
    if (!reviews.length) return

    pendingReviewIndex.current = (index + reviews.length) % reviews.length
    setIsCardVisible(false)
    window.clearTimeout(transitionTimeout.current)
    transitionTimeout.current = window.setTimeout(() => {
      setReviewIndex(pendingReviewIndex.current)
      window.requestAnimationFrame(() => setIsCardVisible(true))
    }, 320)
  }, [reviews.length])

  const changeReview = useCallback(
    direction => showReview(pendingReviewIndex.current + direction),
    [showReview]
  )

  useEffect(() => {
    if (reviews.length < 2 || isCardHovered) return

    const timer = window.setTimeout(() => changeReview(1), 7000)
    return () => window.clearTimeout(timer)
  }, [changeReview, isCardHovered, reviewIndex, reviews.length])

  // Worked out from the reviews loaded here
  const average = reviews.length
    ? reviews.reduce((sum, item) => sum + (Number(item.rating) || 0), 0) / reviews.length
    : 0
  const upNext = reviews.length > 1
    ? Array.from({ length: Math.min(4, reviews.length - 1) }, (_, step) => (reviewIndex + step + 1) % reviews.length)
    : []
  const initialOf = name => (name || 'O').trim().charAt(0).toUpperCase()

  const statusMessage = error
    ? typeof error === 'string' ? error : 'Unable to load reviews.'
    : 'No reviews yet.'

  const arrowClass =
    'grid size-11 place-items-center rounded-full border border-line bg-white text-ink transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-line disabled:hover:bg-white disabled:hover:text-ink'
  const fade = `transition-opacity duration-[320ms] ease-[cubic-bezier(.22,.61,.36,1)] ${
    isCardVisible ? 'opacity-100' : 'opacity-0'
  }`

  return (
    <section aria-labelledby='website-reviews-title' className='border-t border-line bg-ivory text-ink'>
      <div className='mx-auto max-w-[1400px] px-[clamp(20px,4vw,56px)] py-[clamp(56px,7vw,96px)]'>
        {/* Heading and rating summary */}
        <div className='flex flex-wrap items-end justify-between gap-6'>
          <div>
            <p className='flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay'>
              <span aria-hidden='true' className='h-px w-9 bg-clay' />
              What shoppers say
            </p>
            <h2
              id='website-reviews-title'
              className='mt-3 font-display text-[clamp(32px,4.2vw,54px)] font-semibold leading-[1.02] tracking-[-0.045em]'
            >
              Loved by shoppers,{' '}
              <em className='font-editorial text-[1.08em] font-normal italic tracking-[-0.03em] text-clay'>store after store.</em>
            </h2>
          </div>

          {reviews.length > 0 && (
            <div className='flex items-center gap-4 rounded-2xl border border-line bg-white px-5 py-4'>
              <p className='font-display text-4xl font-semibold leading-none tabular-nums'>{average.toFixed(1)}</p>
              <div>
                <p aria-label={`Average rating ${average.toFixed(1)} out of 5`} className='text-[15px] tracking-[3px] text-clay'>
                  {'★'.repeat(Math.round(average))}
                  <span className='text-ink/15'>{'★'.repeat(5 - Math.round(average))}</span>
                </p>
                <p className='mt-1 text-xs text-ink-soft'>
                  From {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Featured review */}
        <div
          className='mt-10 grid overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'
          onMouseEnter={() => setIsCardHovered(true)}
          onMouseLeave={() => setIsCardHovered(false)}
        >
          <div className='relative h-[300px] overflow-hidden bg-stone sm:h-[380px] md:h-auto md:min-h-[440px]'>
            {loading ? (
              <Skeleton dark className='absolute inset-0' />
            ) : reviewVideo ? (
              <video
                src={reviewVideo}
                poster={reviewImage}
                controls
                aria-label='Review video'
                className={`absolute inset-0 size-full object-cover ${fade}`}
              />
            ) : (
              <img
                src={resizedImage(reviewImage, 1000)}
                alt={reviewImages.length ? 'Photo shared with this review' : 'Camel blazer outfit'}
                loading='lazy'
                onError={showFallbackImage}
                className={`absolute inset-0 size-full object-cover object-[center_20%] ${fade}`}
              />
            )}
            {reviewImages.length > 0 && !loading && (
              <span className='absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink backdrop-blur'>
                Shopper photo
              </span>
            )}
          </div>

          <div className='flex flex-col p-6 sm:p-10 lg:p-12'>
            <div
              role={loading ? 'status' : undefined}
              aria-label={loading ? 'Loading customer review' : undefined}
              aria-busy={loading}
              aria-live='polite'
              className={`flex min-h-[220px] flex-1 flex-col justify-center ${fade}`}
            >
              {loading ? (
                <div aria-hidden='true'>
                  <Skeleton className='mb-4 h-9 w-full' />
                  <Skeleton className='mb-4 h-9 w-11/12' />
                  <Skeleton className='mb-8 h-9 w-2/3' />
                  <Skeleton className='h-4 w-40' />
                </div>
              ) : review ? (
                <figure>
                  <span aria-hidden='true' className='block font-editorial text-7xl leading-[0.6] text-clay/30'>“</span>
                  <p aria-label={`Rated ${rating} out of 5`} className='mt-4 text-[15px] tracking-[4px] text-clay'>
                    {'★'.repeat(rating)}
                    <span className='text-ink/15'>{'★'.repeat(5 - rating)}</span>
                  </p>
                  <blockquote className='mt-4 max-w-[26ch] font-editorial text-[clamp(26px,3vw,44px)] leading-[1.18] tracking-[-0.01em]'>
                    {review.message}
                  </blockquote>
                  <figcaption className='mt-8 flex items-center gap-3'>
                    <span aria-hidden='true' className='grid size-11 place-items-center rounded-full bg-clay/10 font-display text-sm font-semibold text-clay'>
                      {initialOf(reviewerName)}
                    </span>
                    <span>
                      <b className='block text-sm font-semibold'>{reviewerName}</b>
                      <span className='text-xs text-ink-soft'>{reviewDate}</span>
                    </span>
                  </figcaption>
                </figure>
              ) : (
                <p role={error ? 'alert' : undefined} className={error ? 'text-bad' : 'text-ink-soft'}>
                  {statusMessage}
                </p>
              )}
            </div>

            <div className='mt-8 flex items-center gap-5 border-t border-line pt-6'>
              <span aria-hidden='true' className='text-[13px] tabular-nums tracking-[0.06em] text-ink-soft'>
                <b className='font-semibold text-ink'>{String(reviews.length ? reviewIndex + 1 : 0).padStart(2, '0')}</b>{' '}
                / {String(reviews.length).padStart(2, '0')}
              </span>
              <div aria-hidden='true' className='h-1 flex-1 overflow-hidden rounded-full bg-ink/10'>
                <span
                  className={`block h-full w-full origin-left rounded-full bg-clay transition-transform duration-[7000ms] ease-linear motion-reduce:duration-0 ${
                    progressIndex === reviewIndex && reviews.length && !isCardHovered ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </div>
              <div className='flex gap-2'>
                <button type='button' aria-label='Previous review' onClick={() => changeReview(-1)} disabled={reviews.length < 2} className={arrowClass}>
                  <span aria-hidden='true'>←</span>
                </button>
                <button type='button' aria-label='Next review' onClick={() => changeReview(1)} disabled={reviews.length < 2} className={arrowClass}>
                  <span aria-hidden='true'>→</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Up next */}
        {upNext.length > 0 && !loading && (
          <ul aria-label='More reviews' className='mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {upNext.map(index => {
              const item = reviews[index]
              const name = item?.userId?.name || 'ORLA customer'
              const stars = Math.min(5, Math.max(0, Math.round(Number(item?.rating) || 0)))
              return (
                <li key={item?._id || index}>
                  <button
                    type='button'
                    onClick={() => showReview(index)}
                    aria-label={`Read the review by ${name}`}
                    className='group flex h-full w-full flex-col rounded-2xl border border-line bg-white p-5 text-left transition-colors hover:border-clay/40 hover:shadow-[0_16px_36px_-28px_rgba(var(--ink-rgb),0.45)]'
                  >
                    <span aria-hidden='true' className='text-[13px] tracking-[3px] text-clay'>
                      {'★'.repeat(stars)}
                      <span className='text-ink/15'>{'★'.repeat(5 - stars)}</span>
                    </span>
                    <span className='mt-3 line-clamp-3 flex-1 text-sm leading-6 text-ink/80'>“{item?.message}”</span>
                    <span className='mt-4 flex items-center gap-2.5'>
                      <span aria-hidden='true' className='grid size-8 place-items-center rounded-full bg-ivory text-xs font-semibold text-clay'>
                        {initialOf(name)}
                      </span>
                      <span className='truncate text-xs font-semibold'>{name}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

export default WebsitesReviews
