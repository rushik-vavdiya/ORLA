import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiEye, FiEyeOff, FiStar } from 'react-icons/fi'
import {
  getAdminReviewsThunk,
  setReviewVisibilityThunk
} from '../../features/websiteReview/redux/websiteReview.thunk.js'

const formatDate = date =>
  new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })

const thClass =
  'px-4 py-3.5 sm:px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'

const GetAllReviews = () => {
  const dispatch = useDispatch()
  const { adminReviews: reviews, loading, error } = useSelector(state => state.websiteReview)

  useEffect(() => {
    dispatch(getAdminReviewsThunk())
  }, [dispatch])

  const hiddenCount = reviews.filter(review => review.isHidden).length

  // Hidden reviews are not shown on the website
  const handleToggle = review => {
    dispatch(setReviewVisibilityThunk({ id: review._id, isHidden: !review.isHidden }))
  }

  return (
    <section className='overflow-hidden border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'>
      <header className='flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-5'>
        <div className='flex items-center gap-4'>
          <span className='grid size-11 place-items-center bg-clay/10 text-clay'>
            <FiStar aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h2 className='font-display text-lg font-semibold tracking-[-0.02em]'>Website reviews</h2>
            <p className='text-sm text-ink-soft'>Choose which reviews show on the website</p>
          </div>
        </div>

        <div className='border border-line bg-ivory px-4 py-2 text-right'>
          <p className='font-display text-xl font-semibold leading-none'>
            {reviews.length - hiddenCount}
            <span className='text-sm text-ink-soft'> shown · {hiddenCount} hidden</span>
          </p>
          <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
            Total reviews: {reviews.length}
          </p>
        </div>
      </header>

      {error && <p className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>{error}</p>}

      <div className='overflow-x-auto'>
        <table className='w-full min-w-[760px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Customer</th>
              <th className={thClass}>Rating</th>
              <th className={thClass}>Review</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className='divide-y divide-line'>
            {reviews.map(review => (
              <tr key={review._id} className='align-top transition-colors hover:bg-ivory/60'>
                <td className='whitespace-nowrap px-4 py-4 sm:px-6'>
                  <p className='font-medium'>{review.userId?.name || 'Deleted user'}</p>
                  <p className='text-[13px] text-ink-soft'>{formatDate(review.createdAt)}</p>
                </td>

                <td className='whitespace-nowrap px-4 py-4 sm:px-6'>
                  <span className='inline-flex items-center gap-1 font-medium'>
                    <FiStar aria-hidden='true' className='size-4 text-warn' />
                    {review.rating}/5
                  </span>
                </td>

                <td className='max-w-md px-4 py-4 text-ink-soft sm:px-6'>
                  <p className='line-clamp-3'>{review.message}</p>
                </td>

                <td className='px-4 py-4 sm:px-6'>
                  <span
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
                      review.isHidden ? 'bg-stone text-ink-soft' : 'bg-ok/10 text-ok'
                    }`}
                  >
                    <span
                      aria-hidden='true'
                      className={`size-1.5 rounded-full ${review.isHidden ? 'bg-ink-soft' : 'bg-ok'}`}
                    />
                    {review.isHidden ? 'Hidden' : 'Shown'}
                  </span>
                </td>

                <td className='px-4 py-4 text-right sm:px-6'>
                  <button
                    type='button'
                    onClick={() => handleToggle(review)}
                    className='inline-flex items-center gap-2 border border-line px-4 py-2 text-xs font-semibold tracking-wide transition-colors hover:border-ink hover:bg-ink hover:text-white'
                  >
                    {review.isHidden ? (
                      <FiEye aria-hidden='true' className='size-4' />
                    ) : (
                      <FiEyeOff aria-hidden='true' className='size-4' />
                    )}
                    {review.isHidden ? 'Show' : 'Hide'}
                  </button>
                </td>
              </tr>
            ))}

            {loading && reviews.length === 0 && (
              <tr>
                <td colSpan={5} className='px-6 py-16 text-center text-ink-soft'>
                  Loading reviews…
                </td>
              </tr>
            )}

            {!loading && !error && reviews.length === 0 && (
              <tr>
                <td colSpan={5} className='px-6 py-16 text-center'>
                  <p className='font-medium'>No reviews yet</p>
                  <p className='mt-1 text-sm text-ink-soft'>Customer reviews will appear here.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default GetAllReviews
