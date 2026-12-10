import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiBriefcase, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import {
  approveSellerThunk,
  getSellersThunk,
  rejectSellerThunk,
  suspendSellerThunk
} from '../../features/seller/redux/seller.thunk.js'

const FILTERS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Suspended', value: 'suspended' }
]

const STATUS_STYLES = {
  pending: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn' },
  approved: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok' },
  rejected: { pill: 'bg-bad/10 text-bad', dot: 'bg-bad' },
  suspended: { pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft' }
}

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('') || '?'

const formatDate = date =>
  new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })

const thClass =
  'px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'

const GetAllSellers = () => {
  const dispatch = useDispatch()
  const { sellers, pagination, loading, error, dashboardStats } = useSelector(state => state.seller)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')

  // Load sellers, optionally only one approval status
  useEffect(() => {
    const params = { page, limit: 10 }
    if (status) params.approvalStatus = status

    dispatch(getSellersThunk(params))
  }, [dispatch, page, status])

  const handleFilter = value => {
    setStatus(value)
    setPage(1)
  }

  // Approving is one click; suspending asks first
  const handleApprove = seller => {
    dispatch(approveSellerThunk(seller._id))
  }

  const handleReject = seller => {
    if (window.confirm(`Reject the application from ${seller.storeName}?`)) {
      dispatch(rejectSellerThunk(seller._id))
    }
  }

  const handleSuspend = seller => {
    if (window.confirm(`Suspend ${seller.storeName}? They will not be able to sell.`)) {
      dispatch(suspendSellerThunk(seller._id))
    }
  }

  // Pending applications waiting for approval, shown as a badge on the Pending tab
  const pendingCount =
    dashboardStats?.approvalStatistics.find(item => item._id === 'pending')?.total ?? 0

  const firstRow = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + sellers.length - 1

  return (
    <section className='overflow-hidden border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'>
      <header className='flex flex-wrap items-center justify-between gap-4 border-b border-line px-4 py-5 sm:px-6'>
        <div className='flex items-center gap-4'>
          <span className='grid size-11 place-items-center bg-clay/10 text-clay'>
            <FiBriefcase aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h2 className='font-display text-lg font-semibold tracking-[-0.02em]'>Sellers</h2>
            <p className='text-sm text-ink-soft'>Review applications and manage seller access</p>
          </div>
        </div>

        {pagination && (
          <div className='border border-line bg-ivory px-4 py-2 text-right'>
            <p className='font-display text-xl font-semibold leading-none'>
              {pagination.totalSellers}
            </p>
            <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
              {status || 'Total'} sellers
            </p>
          </div>
        )}
      </header>

      <div className='flex gap-2 overflow-x-auto border-b border-line px-4 py-3 sm:px-6'>
        {FILTERS.map(filter => (
          <button
            key={filter.label}
            type='button'
            onClick={() => handleFilter(filter.value)}
            className={`shrink-0 border px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors ${
              status === filter.value
                ? 'border-ink bg-ink text-ivory'
                : 'border-line text-ink-soft hover:border-ink hover:text-ink'
            }`}
          >
            {filter.label}
            {filter.value === 'pending' && pendingCount > 0 && (
              <span className='ml-2 inline-grid min-w-[20px] place-items-center rounded-full bg-clay px-1.5 text-[10px] font-semibold leading-5 text-white'>
                {pendingCount > 99 ? '99+' : pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <p className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>{error}</p>
      )}

      <div className='overflow-x-auto'>
        <table className='w-full min-w-[640px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Store</th>
              <th className={thClass}>Owner</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Applied</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className='divide-y divide-line'>
            {sellers.map(seller => {
              const style = STATUS_STYLES[seller.approvalStatus] || STATUS_STYLES.suspended

              return (
                <tr key={seller._id} className='transition-colors hover:bg-ivory/60'>
                  <td className='px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3.5'>
                      {seller.logo?.url ? (
                        <img loading='lazy'
                          src={seller.logo.url}
                          alt=''
                          className='size-10 shrink-0 rounded-full object-cover'
                        />
                      ) : (
                        <span
                          aria-hidden='true'
                          className='grid size-10 shrink-0 place-items-center rounded-full bg-ink font-display text-xs font-semibold tracking-wide text-ivory'
                        >
                          {getInitials(seller.storeName)}
                        </span>
                      )}
                      <div className='min-w-0'>
                        <p className='truncate font-medium'>{seller.storeName}</p>
                        <p className='truncate text-[13px] capitalize text-ink-soft'>
                          {seller.sellerType || 'Seller'}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className='px-4 py-4 sm:px-6'>
                    <p className='truncate'>{seller.user?.name}</p>
                    <p className='truncate text-[13px] text-ink-soft'>{seller.user?.email}</p>
                  </td>

                  <td className='px-4 py-4 sm:px-6'>
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium capitalize ${style.pill}`}
                    >
                      <span aria-hidden='true' className={`size-1.5 rounded-full ${style.dot}`} />
                      {seller.approvalStatus}
                    </span>
                  </td>

                  <td className='whitespace-nowrap px-4 py-4 text-ink-soft sm:px-6'>
                    {formatDate(seller.createdAt)}
                  </td>

                  <td className='px-4 py-4 text-right sm:px-6'>
                    {seller.approvalStatus === 'pending' && (
                      <div className='flex justify-end gap-2'>
                        <button
                          type='button'
                          onClick={() => handleReject(seller)}
                          disabled={loading}
                          className='min-w-[80px] border border-bad/30 px-4 py-2 text-xs font-semibold tracking-wide text-bad transition-colors hover:border-bad hover:bg-bad hover:text-white disabled:cursor-not-allowed disabled:opacity-50'
                        >
                          Reject
                        </button>
                        <button
                          type='button'
                          onClick={() => handleApprove(seller)}
                          disabled={loading}
                          className='min-w-[80px] border border-ok/30 px-4 py-2 text-xs font-semibold tracking-wide text-ok transition-colors hover:border-ok hover:bg-ok hover:text-white disabled:cursor-not-allowed disabled:opacity-50'
                        >
                          Approve
                        </button>
                      </div>
                    )}
                    {seller.approvalStatus === 'approved' && (
                      <button
                        type='button'
                        onClick={() => handleSuspend(seller)}
                        disabled={loading}
                        className='min-w-[88px] border border-bad/30 px-4 py-2 text-xs font-semibold tracking-wide text-bad transition-colors hover:border-bad hover:bg-bad hover:text-white disabled:cursor-not-allowed disabled:opacity-50'
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}

            {loading && sellers.length === 0 && (
              <tr>
                <td colSpan={5} className='px-6 py-16 text-center text-ink-soft'>
                  Loading sellers…
                </td>
              </tr>
            )}

            {!loading && !error && sellers.length === 0 && (
              <tr>
                <td colSpan={5} className='px-6 py-16 text-center'>
                  <p className='font-medium'>No sellers found</p>
                  <p className='mt-1 text-sm text-ink-soft'>
                    {status ? `There are no ${status} sellers.` : 'Seller applications will appear here.'}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalSellers > 0 && (
        <footer className='flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ivory/40 px-4 py-4 text-sm sm:px-6'>
          <p className='text-ink-soft'>
            Showing <span className='font-medium text-ink'>{firstRow}–{lastRow}</span> of{' '}
            <span className='font-medium text-ink'>{pagination.totalSellers}</span>
          </p>

          {pagination.totalPages > 1 && (
            <div className='flex items-center gap-3'>
              <span className='text-ink-soft'>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className='flex'>
                <button
                  type='button'
                  onClick={() => setPage(page - 1)}
                  disabled={!pagination.hasPrevPage || loading}
                  aria-label='Previous page'
                  className='grid size-9 place-items-center border border-line bg-white transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line'
                >
                  <FiChevronLeft aria-hidden='true' className='size-4' />
                </button>
                <button
                  type='button'
                  onClick={() => setPage(page + 1)}
                  disabled={!pagination.hasNextPage || loading}
                  aria-label='Next page'
                  className='-ml-px grid size-9 place-items-center border border-line bg-white transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line'
                >
                  <FiChevronRight aria-hidden='true' className='size-4' />
                </button>
              </div>
            </div>
          )}
        </footer>
      )}
    </section>
  )
}

export default GetAllSellers
