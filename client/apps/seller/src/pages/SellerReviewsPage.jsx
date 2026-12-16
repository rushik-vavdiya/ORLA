import { useCallback, useEffect, useState } from 'react'
import { FiEye, FiEyeOff, FiStar } from 'react-icons/fi'
import {
  getManagedProductReviews,
  setManagedProductReviewVisibility
} from '@shared/api/productReviews.api.js'
import {
  getManagedSellerReviews,
  setManagedSellerReviewVisibility
} from '@shared/api/sellerReviews.api.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import TableSkeleton from '@shared/components/panel/TableSkeleton.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate } from '@shared/utils/format.js'

const PAGE_SIZE = 10

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Could not load reviews. Please try again.'

const SellerReviewsPage = ({ type }) => {
  const isProductReview = type === 'product'
  const title = isProductReview ? 'Product reviews' : 'Store reviews'
  const getReviews = isProductReview ? getManagedProductReviews : getManagedSellerReviews
  const setVisibility = isProductReview
    ? setManagedProductReviewVisibility
    : setManagedSellerReviewVisibility
  const [reviews, setReviews] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getReviews({ page, limit: PAGE_SIZE, search: search || undefined })
      .then(response => {
        if (!active) return
        setError('')
        setReviews(response.data.data.reviews)
        setPagination(response.data.data.pagination)
      })
      .catch(requestError => {
        if (active) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [getReviews, page, search, reloadKey])

  const handleSearch = useCallback(value => {
    setLoading(true)
    setReviews([])
    setPagination(null)
    setPage(1)
    setSearch(value)
  }, [])

  const retry = () => {
    setLoading(true)
    setError('')
    setReloadKey(key => key + 1)
  }

  const changePage = nextPage => {
    setLoading(true)
    setReviews([])
    setPagination(null)
    setPage(nextPage)
  }

  const toggleVisibility = async review => {
    setUpdatingId(review._id)
    setError('')

    try {
      const response = await setVisibility(review._id, !review.isHidden)
      const updatedReview = response.data.data.review
      setReviews(current =>
        current.map(item => item._id === updatedReview._id ? updatedReview : item)
      )
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setUpdatingId(null)
    }
  }

  const columnCount = isProductReview ? 6 : 5

  return (
    <TablePanel
      icon={FiStar}
      title={title}
      description='Choose which customer reviews are visible on your storefront'
      count={pagination?.totalReviews}
      countLabel={search ? 'Matching reviews' : 'Total reviews'}
    >
      <SearchBox onSearch={handleSearch} placeholder='Search reviews by customer or text' />

      {error && (
        <div role='alert' className='flex flex-wrap items-center justify-between gap-3 border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>
          <span>{error}</span>
          <button type='button' onClick={retry} className='font-semibold underline underline-offset-4'>Try again</button>
        </div>
      )}

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[760px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Customer</th>
              {isProductReview && <th className={thClass}>Product</th>}
              <th className={thClass}>Rating</th>
              <th className={thClass}>Review</th>
              <th className={thClass}>Visibility</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className={`divide-y divide-line transition-opacity duration-300 ${loading && reviews.length > 0 ? 'opacity-50' : ''}`}>
            {reviews.map(review => (
              <tr key={review._id} className='align-top transition-colors hover:bg-ivory/60'>
                <td data-label='Customer' className='whitespace-nowrap px-4 py-4 sm:px-6'>
                  <p className='font-medium'>{review.userId?.name || 'Deleted customer'}</p>
                  <p className='text-[13px] text-ink-soft'>{formatDate(review.createdAt)}</p>
                </td>

                {isProductReview && (
                  <td data-label='Product' className='max-w-[180px] px-4 py-4 sm:px-6'>
                    <p className='line-clamp-2 font-medium'>{review.productId?.title || 'Deleted product'}</p>
                  </td>
                )}

                <td data-label='Rating' className='whitespace-nowrap px-4 py-4 sm:px-6'>
                  <span className='inline-flex items-center gap-1 font-medium'>
                    <FiStar aria-hidden='true' className='size-4 text-warn' />
                    {review.rating}/5
                  </span>
                </td>

                <td data-label='Review' data-wide className='max-w-md px-4 py-4 sm:px-6'>
                  {review.headline && <p className='font-medium text-ink'>{review.headline}</p>}
                  <p className='line-clamp-3 text-ink-soft'>{review.comment || 'No written comment.'}</p>
                  {review.media?.length > 0 && (
                    <p className='mt-1 text-xs text-ink-soft'>
                      {review.media.length} photo/video {review.media.length === 1 ? 'attachment' : 'attachments'}
                    </p>
                  )}
                </td>

                <td data-label='Visibility' className='px-4 py-4 sm:px-6'>
                  <StatusPill
                    pill={review.isHidden ? 'bg-stone text-ink-soft' : 'bg-ok/10 text-ok'}
                    dot={review.isHidden ? 'bg-ink-soft' : 'bg-ok'}
                  >
                    {review.isHidden ? 'Hidden' : 'Shown'}
                  </StatusPill>
                </td>

                <td data-label='' className='px-4 py-4 text-right sm:px-6'>
                  <button
                    type='button'
                    onClick={() => toggleVisibility(review)}
                    disabled={updatingId !== null}
                    aria-label={`${review.isHidden ? 'Show' : 'Hide'} review by ${review.userId?.name || 'customer'}`}
                    className='inline-flex items-center gap-2 border border-line px-4 py-2 text-xs font-semibold tracking-wide transition-colors hover:border-ink hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50'
                  >
                    {review.isHidden ? (
                      <FiEye aria-hidden='true' className='size-4' />
                    ) : (
                      <FiEyeOff aria-hidden='true' className='size-4' />
                    )}
                    {updatingId === review._id ? 'Saving…' : review.isHidden ? 'Show' : 'Hide'}
                  </button>
                </td>
              </tr>
            ))}

            {loading && reviews.length === 0 && (
              <TableSkeleton columns={isProductReview ? ['text', 'text', 'line', 'text', 'pill', 'button'] : ['text', 'line', 'text', 'pill', 'button']} label='Loading reviews…' />
            )}

            {!loading && !error && reviews.length === 0 && (
              <TableMessage
                colSpan={columnCount}
                title={search ? 'No matching reviews' : 'No reviews yet'}
                hint={search ? 'Try another word or customer name.' : 'Customer reviews will appear here after a purchase.'}
              />
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalReviews > 0 && (
        <Pagination
          firstRow={(pagination.page - 1) * pagination.limit + 1}
          lastRow={(pagination.page - 1) * pagination.limit + reviews.length}
          total={pagination.totalReviews}
          page={pagination.page}
          totalPages={pagination.totalPages}
          hasPrev={pagination.hasPrevPage}
          hasNext={pagination.hasNextPage}
          disabled={loading}
          onPrev={() => changePage(page - 1)}
          onNext={() => changePage(page + 1)}
        />
      )}
    </TablePanel>
  )
}

export default SellerReviewsPage
