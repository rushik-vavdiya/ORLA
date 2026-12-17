import { useCallback, useEffect, useRef, useState } from 'react'
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import Avatar from '../common/Avatar.jsx'

// Five stars, filled up to the rating (halves work too: 3.5 fills three and a half)
const Stars = ({ rating }) => (
  <span role='img' aria-label={`${rating} out of 5 stars`} className='relative inline-block text-sm leading-none tracking-[0.15em]'>
    <span aria-hidden='true' className='text-line'>★★★★★</span>
    <span
      aria-hidden='true'
      className='absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-clay'
      style={{ width: `${(rating / 5) * 100}%` }}
    >
      ★★★★★
    </span>
  </span>
)

// Reviews in a row you can swipe or move with the arrow buttons
const ReviewSlider = ({ reviews }) => {
  const track = useRef(null)
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoForward, setCanGoForward] = useState(false)
  const [progress, setProgress] = useState(0)

  // Works out which arrows are active and how far the row has moved
  const updatePosition = useCallback(() => {
    const row = track.current
    if (!row) return

    const maxScroll = row.scrollWidth - row.clientWidth
    setCanGoBack(row.scrollLeft > 4)
    setCanGoForward(row.scrollLeft < maxScroll - 4)
    setProgress(maxScroll > 0 ? row.scrollLeft / maxScroll : 1)
  }, [])

  useEffect(() => {
    updatePosition()
    window.addEventListener('resize', updatePosition)
    return () => window.removeEventListener('resize', updatePosition)
  }, [updatePosition, reviews.length])

  // Moves the row by one review card
  const move = direction => {
    const row = track.current
    const card = row?.firstElementChild
    if (!card) return

    row.scrollBy({ left: direction * (card.offsetWidth + 16), behavior: 'smooth' })
  }

  return (
    <div className='mt-6'>
      <div className='mb-4 flex items-center justify-between gap-4'>
        <p className='text-xs text-ink-soft'>Swipe or use the arrows to read more reviews</p>

        <div className='flex gap-2'>
          <button
            type='button'
            onClick={() => move(-1)}
            disabled={!canGoBack}
            aria-label='Previous reviews'
            className='grid size-10 place-items-center border border-line bg-white text-ink transition-colors hover:border-ink hover:bg-ink hover:text-ivory disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-line disabled:hover:bg-white disabled:hover:text-ink'
          >
            <FiChevronLeft aria-hidden='true' className='size-5' />
          </button>
          <button
            type='button'
            onClick={() => move(1)}
            disabled={!canGoForward}
            aria-label='Next reviews'
            className='grid size-10 place-items-center border border-line bg-white text-ink transition-colors hover:border-ink hover:bg-ink hover:text-ivory disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-line disabled:hover:bg-white disabled:hover:text-ink'
          >
            <FiChevronRight aria-hidden='true' className='size-5' />
          </button>
        </div>
      </div>

      <ul
        ref={track}
        onScroll={updatePosition}
        className='flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
      >
        {reviews.map(review => (
          <li
            key={review._id}
            className='flex shrink-0 basis-full snap-start flex-col border border-line bg-white p-6 md:basis-[calc(50%-0.5rem)] xl:basis-[calc(33.333%-0.667rem)]'
          >
            <div className='flex items-start justify-between gap-3'>
              <Stars rating={review.rating} />
              <span className='font-display text-3xl leading-none text-clay/40' aria-hidden='true'>”</span>
            </div>

            <p className='mt-4 text-sm font-semibold'>
              {review.headline || `${review.rating} out of 5 stars`}
            </p>
            <p className='mt-2 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft'>
              {review.comment}
            </p>

            <div className='mt-6 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-ink-soft'>
              <span className='flex min-w-0 items-center gap-2.5'>
                <Avatar
                  src={review.userId?.profileImage?.url}
                  name={review.userId?.name || 'Customer'}
                  className='size-9 text-[11px] !bg-stone !text-ink'
                />
                <span className='truncate font-medium text-ink'>{review.userId?.name || 'Customer'}</span>
              </span>
              <time dateTime={review.createdAt} className='shrink-0'>
                {new Date(review.createdAt).toLocaleDateString()}
              </time>
            </div>
          </li>
        ))}
      </ul>

      {/* How far through the reviews you are */}
      <div className='mt-5 h-0.5 w-full bg-line' aria-hidden='true'>
        <div className='h-full bg-ink transition-[width] duration-300' style={{ width: `${Math.max(8, progress * 100)}%` }} />
      </div>
    </div>
  )
}

export default ReviewSlider
