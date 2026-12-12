import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Container from '../ui/Container.jsx'
import { Skeleton } from '../ui/Skeleton.jsx'
import { getReviewsThunk } from '../../features/websiteReview/redux/websiteReview.thunk.js'
import reviewFallbackImage from '../../assets/hero/camel-blazer.webp'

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
  const reviewImages = Array.isArray(review?.images)
    ? review.images.filter(image => typeof image === 'string' && image.trim())
    : []
  const reviewImage = reviewImages[0] || reviewFallbackImage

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

  const reviewerName = review?.userId?.name || 'ORLA customer'
  const rating = review
    ? Math.min(5, Math.max(0, Math.round(Number(review.rating) || 0)))
    : 0
  const reviewMessage = (() => {
    if (review?.message) return review.message
    if (loading) return 'Loading reviews...'
    if (error) return typeof error === 'string' ? error : 'Unable to load reviews.'
    return 'No reviews yet.'
  })()
  const reviewDate = review?.createdAt
    ? new Date(review.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
      })
    : 'ORLA community'

  return (
    <section
      aria-labelledby='website-reviews-title'
      className='home-section border-t border-line bg-white text-ink'
    >
      <Container className='grid grid-cols-[minmax(0,4fr)_minmax(0,7fr)] items-center gap-[clamp(40px,6vw,110px)] max-[1101px]:grid-cols-1 max-[1101px]:gap-10'>
        <div>
          <p className='mb-[22px] text-[12px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
            What shoppers say
          </p>
          <h2
            id='website-reviews-title'
            className='mb-[18px] max-w-[12ch] font-display text-[clamp(34px,3.5vw,60px)] font-semibold leading-[1.04] tracking-[-0.035em] max-[1101px]:max-w-[18ch]'
          >
            Loved by shoppers,{' '}
            <em className='font-editorial text-[1.1em] font-normal italic leading-[0.9] tracking-[-0.01em] text-clay'>
              store after store.
            </em>
          </h2>
          <p className='max-w-[36ch] text-[clamp(16px,1.15vw,18px)] leading-[1.6] text-ink-soft'>
            Notes from people who mixed pieces from different labels in one order.
          </p>

          <div className='mt-10 flex items-center gap-[10px] max-[1101px]:mt-7'>
            <button
              type='button'
              aria-label='Previous review'
              onClick={() => changeReview(-1)}
              disabled={reviews.length < 2}
              className='grid size-12 place-items-center rounded-full border border-ink text-[16px] text-ink transition-colors duration-300 hover:bg-ink hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink'
            >
              <span aria-hidden='true'>←</span>
            </button>
            <button
              type='button'
              aria-label='Next review'
              onClick={() => changeReview(1)}
              disabled={reviews.length < 2}
              className='grid size-12 place-items-center rounded-full border border-ink text-[16px] text-ink transition-colors duration-300 hover:bg-ink hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink'
            >
              <span aria-hidden='true'>→</span>
            </button>
            <span
              aria-hidden='true'
              className='ml-[14px] text-[13px] tabular-nums tracking-[0.06em] text-ink-soft'
            >
              <b className='font-semibold text-ink'>
                {String(reviews.length ? reviewIndex + 1 : 0).padStart(2, '0')}
              </b>{' '}
              / {String(reviews.length).padStart(2, '0')}
            </span>
          </div>
          <div
            aria-hidden='true'
            className='mt-[22px] h-[2px] max-w-[260px] overflow-hidden bg-line'
          >
            <span
              className={`block h-full w-full origin-left bg-clay transition-transform duration-[7000ms] ease-linear motion-reduce:duration-0 ${
                progressIndex === reviewIndex && reviews.length
                  ? 'scale-x-100'
                  : 'scale-x-0'
              }`}
            />
          </div>

          <p className='mt-7 text-[12px] text-ink-soft'>
            Reviews shared by shoppers in the ORLA community.
          </p>
        </div>

        <article
          role={loading ? 'status' : undefined}
          aria-label={loading ? 'Loading customer review' : undefined}
          aria-busy={loading}
          aria-live='polite'
          onMouseEnter={() => setIsCardHovered(true)}
          onMouseLeave={() => {
            setIsCardHovered(false)
            changeReview(1)
          }}
          className={`grid min-h-[460px] grid-cols-[minmax(0,5fr)_minmax(0,7fr)] border border-line bg-ivory transition-[opacity,transform] duration-[320ms] ease-[cubic-bezier(.22,.61,.36,1)] max-[701px]:min-h-0 max-[701px]:grid-cols-1 ${
            isCardVisible ? 'translate-y-0 opacity-100' : 'translate-y-[10px] opacity-0'
          }`}
        >
          <div className='relative aspect-auto min-h-[460px] overflow-hidden bg-stone max-[701px]:aspect-[4/3] max-[701px]:min-h-0'>
            {loading ? (
              <Skeleton dark className='absolute inset-0' />
            ) : review?.video ? (
              <video
                src={review.video}
                poster={reviewImage}
                controls
                aria-label='Review video'
                className='absolute inset-0 size-full object-cover'
              />
            ) : (
              <img
                src={reviewImage}
                alt={reviewImages.length ? 'Photo shared with this review' : 'Camel blazer outfit'}
                loading='lazy'
                onError={event => {
                  if (event.currentTarget.dataset.fallbackApplied) return
                  event.currentTarget.dataset.fallbackApplied = 'true'
                  event.currentTarget.src = reviewFallbackImage
                }}
                className='absolute inset-0 size-full object-cover object-[center_22%]'
              />
            )}
          </div>

          <div className='flex flex-col p-[clamp(28px,3.2vw,52px)] max-[701px]:px-[22px] max-[701px]:py-[26px]'>
            {loading ? (
              <div aria-hidden='true' className='flex h-full flex-col'>
                <Skeleton className='mb-[22px] h-[33px] w-11 max-[701px]:mb-4 max-[701px]:h-[26px] max-[701px]:w-[34px]' />
                <Skeleton className='mb-[14px] h-4 w-28' />
                <Skeleton className='mb-3 h-6 w-full' />
                <Skeleton className='mb-3 h-6 w-11/12' />
                <Skeleton className='mb-8 h-6 w-3/4' />
                <div className='mt-auto flex flex-wrap items-center justify-between gap-[18px] border-t border-line pt-7'>
                  <div className='flex items-center gap-3'>
                    <Skeleton className='size-11 shrink-0 rounded-full' />
                    <span>
                      <Skeleton className='h-4 w-24' />
                      <Skeleton className='mt-2 h-3 w-20' />
                    </span>
                  </div>
                  <span className='flex flex-col items-end max-[701px]:items-start'>
                    <Skeleton className='h-3 w-24' />
                    <Skeleton className='mt-2 h-4 w-28' />
                    <Skeleton className='mt-2 h-3 w-20' />
                  </span>
                </div>
              </div>
            ) : (
              <>
                <svg
                  aria-hidden='true'
                  viewBox='0 0 48 36'
                  className='mb-[22px] h-[33px] w-11 text-clay max-[701px]:mb-4 max-[701px]:h-[26px] max-[701px]:w-[34px]'
                >
                  <path
                    fill='currentColor'
                    d='M0 36V21.6C0 9.4 6.3 2.2 18.9 0l2 4.6C14 6.6 10.6 10.6 10.4 17H20v19H0Zm27.6 0V21.6C27.6 9.4 33.9 2.2 46.5 0l2 4.6c-6.9 2-10.3 6-10.5 12.4h9.6v19H27.6Z'
                  />
                </svg>

                <p
                  aria-label={review ? `Rated ${rating} out of 5` : 'No review rating'}
                  className='mb-[14px] text-[14px] tracking-[4px] text-clay'
                >
                  {'★'.repeat(rating)}
                  {'☆'.repeat(5 - rating)}
                </p>

                <blockquote
                  role={!review && error ? 'alert' : undefined}
                  className={`mb-8 font-display text-[clamp(21px,1.75vw,28px)] font-medium leading-[1.35] tracking-[-0.02em] ${
                    !review && error ? 'text-bad' : 'text-ink'
                  }`}
                >
                  {reviewMessage}
                </blockquote>

                <div className='mt-auto flex flex-wrap items-center justify-between gap-[18px] border-t border-line pt-7'>
                  <div className='flex items-center gap-3'>
                    <span
                      aria-hidden='true'
                      className='grid size-11 shrink-0 place-items-center rounded-full bg-stone font-semibold text-ink'
                    >
                      {reviewerName.charAt(0).toUpperCase()}
                    </span>
                    <span>
                      <b className='block text-[14px] font-semibold text-ink'>
                        {reviewerName}
                      </b>
                      <small className='block text-[12.5px] text-ink-soft'>
                        Customer review
                      </small>
                    </span>
                  </div>

                  <div className='border-b border-transparent py-2 text-right max-[701px]:text-left'>
                    <small className='block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-clay'>
                      Website review
                    </small>
                    <b className='block text-[14px] font-semibold text-ink'>
                      ORLA experience
                    </b>
                    <span className='block text-[12px] text-ink-soft'>
                      {reviewDate}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </article>
      </Container>
    </section>
  )
}

export default WebsitesReviews
