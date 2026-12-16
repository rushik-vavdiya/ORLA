import { resizedImage } from '@shared/utils/image.js'
import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiEye, FiEyeOff, FiStar } from 'react-icons/fi'
import {
  getAdminReviewsThunk,
  setReviewVisibilityThunk
} from '@shared/redux/thunks/websiteReview.thunk.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import TableSkeleton from '@shared/components/panel/TableSkeleton.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import usePagedRows from '@shared/components/panel/usePagedRows.js'
import filterRows from '@shared/utils/filterRows.js'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate } from '@shared/utils/format.js'

const GetAllReviews = () => {
  const dispatch = useDispatch()
  const { adminReviews: reviews, loading, error } = useSelector(state => state.websiteReview)

  useEffect(() => {
    dispatch(getAdminReviewsThunk())
  }, [dispatch])

  const [search, setSearch] = useState('')
  const matches = filterRows(reviews, search, review => [review.userId?.name, review.message])
  const { pageRows, pagination, setPage } = usePagedRows(matches)

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [setPage])

  const hiddenCount = reviews.filter(review => review.isHidden).length

  // Hidden reviews are not shown on the website
  const handleToggle = review => {
    dispatch(setReviewVisibilityThunk({ id: review._id, isHidden: !review.isHidden }))
  }

  return (
    <TablePanel
      icon={FiStar}
      title='Website reviews'
      description='Choose which reviews show on the website'
      count={
        <>
          {reviews.length - hiddenCount}
          <span className='text-sm text-ink-soft'> shown · {hiddenCount} hidden</span>
        </>
      }
      countLabel={`Total reviews: ${reviews.length}`}
    >
      {error && <PanelError>{error}</PanelError>}

      <SearchBox onSearch={handleSearch} placeholder='Search reviews by customer or text' />

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[760px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Customer</th>
              <th className={thClass}>Rating</th>
              <th className={thClass}>Review</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className={`divide-y divide-line transition-opacity duration-300 ${loading && reviews.length > 0 ? 'opacity-50' : ''}`}>
            {pageRows.map(review => (
              <tr key={review._id} className='align-top transition-colors hover:bg-ivory/60'>
                <td data-label='Customer' className='whitespace-nowrap px-4 py-4 sm:px-6'>
                  <p className='font-medium'>{review.userId?.name || 'Deleted user'}</p>
                  <p className='text-[13px] text-ink-soft'>{formatDate(review.createdAt)}</p>
                </td>

                <td data-label='Rating' className='whitespace-nowrap px-4 py-4 sm:px-6'>
                  <span className='inline-flex items-center gap-1 font-medium'>
                    <FiStar aria-hidden='true' className='size-4 text-warn' />
                    {review.rating}/5
                  </span>
                </td>

                <td data-label='Review' data-wide className='max-w-md px-4 py-4 text-ink-soft sm:px-6'>
                  <p className='line-clamp-3'>{review.message}</p>
                  {review.media?.length > 0 && (
                    <ul className='mt-2 flex flex-wrap gap-2'>
                      {review.media.map(item => (
                        <li key={item.publicId}>
                          <a href={item.url} target='_blank' rel='noreferrer' aria-label={item.kind === 'video' ? 'Open review video' : 'Open review photo'} className='relative block size-12 overflow-hidden border border-line bg-stone/50 hover:border-ink'>
                            {item.kind === 'video' ? (
                              <>
                                <video src={`${item.url}#t=0.1`} preload='metadata' muted className='size-full object-cover' />
                                <span aria-hidden='true' className='absolute inset-0 grid place-items-center bg-ink/30 text-xs text-white'>▶</span>
                              </>
                            ) : (
                              <img src={resizedImage(item.url, 240)} alt='' loading='lazy' className='size-full object-cover' />
                            )}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </td>

                <td data-label='Status' className='px-4 py-4 sm:px-6'>
                  <StatusPill pill={review.isHidden ? 'bg-stone text-ink-soft' : 'bg-ok/10 text-ok'} dot={review.isHidden ? 'bg-ink-soft' : 'bg-ok'}>
                      {review.isHidden ? 'Hidden' : 'Shown'}
                    </StatusPill>
                </td>

                <td data-label='' className='px-4 py-4 text-right sm:px-6'>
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
              <TableSkeleton columns={['text', 'line', 'text', 'pill', 'button']} label='Loading reviews…' />
            )}

            {!loading && !error && reviews.length === 0 && (
              <TableMessage colSpan={5} title='No reviews yet' hint='Customer reviews will appear here.' />
            )}

            {search && reviews.length > 0 && matches.length === 0 && (
              <TableMessage colSpan={5} title='Nothing matches your search' />
            )}
          </tbody>
        </table>
      </div>

      {pagination.total > 0 && <Pagination {...pagination} />}
    </TablePanel>
  )
}

export default GetAllReviews
