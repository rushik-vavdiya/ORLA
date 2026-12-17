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

  const changeReview = useCallback(direction => {
    if (!reviews.length) return

    pendingReviewIndex.current =
      (pendingReviewIndex.current + direction + reviews.length) % reviews.length
    setIsCardVisible(false)
    window.clearTimeout(transitionTimeout.current)
    transitionTimeout.current = window.setTimeout(() => {
      setReviewIndex(pendingReviewIndex.current)
      window.requestAnimationFrame(() => setIsCardVisible(true))
    }, 320)
  }, [reviews.length])

  useEffect(() => {
    if (reviews.length < 2 || isCardHovered) return

    const timer = window.setTimeout(() => changeReview(1), 7000)
    return () => window.clearTimeout(timer)
  }, [changeReview, isCardHovered, reviewIndex, reviews.length])

  const statusMessage = error
    ? typeof error === 'string' ? error : 'Unable to load reviews.'
    : 'No reviews yet.'

  const arrowClass =
    'grid size-11 place-items-center border-l border-ink/15 text-[15px] text-ink transition-colors duration-300 hover:bg-ink hover:text-ivory focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink'
  const fade = `transition-opacity duration-[320ms] ease-[cubic-bezier(.22,.61,.36,1)] ${
    isCardVisible ? 'opacity-100' : 'opacity-0'
  }`

  return (
    <section
      aria-labelledby='website-reviews-title'
      className='border-y border-line bg-ivory text-ink'
    >
      <div
        className='mx-auto grid max-w-[1700px] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'
        onMouseEnter={() => setIsCardHovered(true)}
        onMouseLeave={() => {
          setIsCardHovered(false)
          changeReview(1)
        }}
      >
        <div className='relative h-[320px] overflow-hidden bg-stone sm:h-[400px] md:h-auto md:min-h-[460px]'>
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
        </div>

        <div className='flex flex-col px-[clamp(22px,5vw,88px)] py-10 md:py-12'>
          <p className='flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-ink-soft'>
            <span className='h-px w-10 bg-clay' />
            What shoppers say
          </p>
          <h2
            id='website-reviews-title'
            className='mt-3 font-editorial text-[clamp(22px,2vw,28px)] font-normal italic leading-tight text-clay'
          >
            Loved by shoppers, store after store.
          </h2>

          <div
            role={loading ? 'status' : undefined}
            aria-label={loading ? 'Loading customer review' : undefined}
            aria-busy={loading}
            aria-live='polite'
            className={`flex min-h-[210px] flex-1 flex-col justify-center py-8 ${fade}`}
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
                <p
                  aria-label={`Rated ${rating} out of 5`}
                  className='mb-4 text-[14px] tracking-[5px] text-clay'
                >
                  {'★'.repeat(rating)}
                  {'☆'.repeat(5 - rating)}
                </p>
                <blockquote className='max-w-[24ch] font-editorial text-[clamp(30px,3.6vw,54px)] leading-[1.14] tracking-[-0.01em]'>
                  “{review.message}”
                </blockquote>
                <figcaption className='mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1'>
                  <b className='text-[11px] font-semibold uppercase tracking-[0.22em]'>
                    {reviewerName}
                  </b>
                  <span className='text-[12px] text-ink-soft'>{reviewDate}</span>
                </figcaption>
              </figure>
            ) : (
              <p role={error ? 'alert' : undefined} className={error ? 'text-bad' : 'text-ink-soft'}>
                {statusMessage}
              </p>
            )}
          </div>

          <div className='flex items-center gap-5 border-t border-ink/15 pt-5'>
            <span aria-hidden='true' className='text-[13px] tabular-nums tracking-[0.06em] text-ink-soft'>
              <b className='font-semibold text-ink'>
                {String(reviews.length ? reviewIndex + 1 : 0).padStart(2, '0')}
              </b>{' '}
              / {String(reviews.length).padStart(2, '0')}
            </span>
            <div aria-hidden='true' className='h-px flex-1 overflow-hidden bg-ink/15'>
              <span
                className={`block h-full w-full origin-left bg-clay transition-transform duration-[7000ms] ease-linear motion-reduce:duration-0 ${
                  progressIndex === reviewIndex && reviews.length
                    ? 'scale-x-100'
                    : 'scale-x-0'
                }`}
              />
            </div>
            <div className='flex border border-l-0 border-ink/15'>
              <button
                type='button'
                aria-label='Previous review'
                onClick={() => changeReview(-1)}
                disabled={reviews.length < 2}
                className={arrowClass}
              >
                <span aria-hidden='true'>←</span>
              </button>
              <button
                type='button'
                aria-label='Next review'
                onClick={() => changeReview(1)}
                disabled={reviews.length < 2}
                className={arrowClass}
              >
                <span aria-hidden='true'>→</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default WebsitesReviews
