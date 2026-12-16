import { resizedImage } from '@shared/utils/image.js'
import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiBriefcase } from 'react-icons/fi'
import {
  approveSellerThunk,
  getSellersThunk,
  rejectSellerThunk,
  suspendSellerThunk
} from '@shared/redux/thunks/seller.thunk.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import TableSkeleton from '@shared/components/panel/TableSkeleton.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate, getInitials } from '@shared/utils/format.js'
import RejectSellerDialog from '../components/RejectSellerDialog.jsx'
import { SELLER_STATUS_STYLES } from '../utils/sellerStatus.js'

const FILTERS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Suspended', value: 'suspended' }
]

const GetAllSellers = () => {
  const [confirm, confirmDialog] = useConfirm()
  const dispatch = useDispatch()
  const { sellers, pagination, loading, error, dashboardStats } = useSelector(state => state.seller)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [rejectTarget, setRejectTarget] = useState(null) // application being rejected

  // Load sellers, optionally only one approval status
  useEffect(() => {
    const params = { page, limit: 10 }
    if (status) params.approvalStatus = status
    if (search) params.search = search

    dispatch(getSellersThunk(params))
  }, [dispatch, page, status, search])

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [])

  const handleFilter = value => {
    setStatus(value)
    setPage(1)
  }

  // Approving is one click; suspending asks first
  const handleApprove = seller => {
    dispatch(approveSellerThunk(seller._id))
  }

  // Rejecting needs a reason, asked in its own popup
  const handleReject = reason => {
    dispatch(rejectSellerThunk({ sellerId: rejectTarget._id, reason }))
    setRejectTarget(null)
  }

  const handleSuspend = async seller => {
    const ok = await confirm({
      title: `Suspend ${seller.storeName}?`,
      message: 'They will not be able to sell until you restore access.',
      confirmLabel: 'Suspend'
    })
    if (ok) {
      dispatch(suspendSellerThunk(seller._id))
    }
  }

  // Pending applications waiting for approval, shown as a badge on the Pending tab
  const pendingCount =
    dashboardStats?.approvalStatistics.find(item => item._id === 'pending')?.total ?? 0

  const firstRow = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + sellers.length - 1

  return (
    <>
    <TablePanel
      icon={FiBriefcase}
      title='Sellers'
      description='Review applications and manage seller access'
      count={pagination?.totalSellers}
      countLabel={search ? 'Matching sellers' : `${status || 'Total'} sellers`}
    >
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

      <SearchBox onSearch={handleSearch} placeholder='Search by store, owner or email' />

      {error && (
        <PanelError>{error}</PanelError>
      )}

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[640px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Store</th>
              <th className={thClass}>Owner</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Applied</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          {/* Old rows stay, dimmed, while the next filter or page loads */}
          <tbody className={`divide-y divide-line transition-opacity duration-300 ${loading && sellers.length > 0 ? 'opacity-50' : ''}`}>
            {sellers.map(seller => {
              const style = SELLER_STATUS_STYLES[seller.approvalStatus] || SELLER_STATUS_STYLES.suspended

              return (
                <tr key={seller._id} className='transition-colors hover:bg-ivory/60'>
                  <td data-label='Store' className='px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3.5'>
                      {seller.logo?.url ? (
                        <img loading='lazy'
                          src={resizedImage(seller.logo.url, 120)}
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

                  <td data-label='Owner' className='px-4 py-4 sm:px-6'>
                    <p className='truncate'>{seller.user?.name}</p>
                    <p className='truncate text-[13px] text-ink-soft'>{seller.user?.email}</p>
                  </td>

                  <td data-label='Status' data-end className='px-4 py-4 sm:px-6'>
                    <StatusPill {...style} className='capitalize'>{seller.approvalStatus}</StatusPill>
                  </td>

                  <td data-label='Applied' className='whitespace-nowrap px-4 py-4 text-ink-soft sm:px-6'>
                    {formatDate(seller.createdAt)}
                    {seller.approvalStatus === 'pending' && seller.resubmittedAt && (
                      <span className='block text-xs font-medium text-warn'>
                        Sent again {formatDate(seller.resubmittedAt)}
                      </span>
                    )}
                  </td>

                  <td data-label='' className='px-4 py-4 text-right sm:px-6'>
                    <div className='flex flex-wrap justify-end gap-2'>
                    <Link
                      to={seller._id}
                      aria-label={`Review ${seller.storeName}`}
                      className='min-w-[80px] border border-line px-4 py-2 text-center text-xs font-semibold tracking-wide transition-colors hover:border-ink hover:bg-ink hover:text-ivory'
                    >
                      Review
                    </Link>
                    {seller.approvalStatus === 'pending' && (
                      <>
                        <button
                          type='button'
                          onClick={() => setRejectTarget(seller)}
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
                      </>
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
                    </div>
                  </td>
                </tr>
              )
            })}

            {loading && sellers.length === 0 && (
              <TableSkeleton columns={['avatar', 'text', 'pill', 'line', 'button']} label='Loading sellers…' />
            )}

            {!loading && !error && sellers.length === 0 && (
              <TableMessage colSpan={5} title='No sellers found' hint={search ? 'Try another store name, owner or email.' : status ? `There are no ${status} sellers.` : 'Seller applications will appear here.'} />
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalSellers > 0 && (
        <Pagination
          firstRow={firstRow}
          lastRow={lastRow}
          total={pagination.totalSellers}
          page={pagination.page}
          totalPages={pagination.totalPages}
          hasPrev={pagination.hasPrevPage}
          hasNext={pagination.hasNextPage}
          disabled={loading}
          onPrev={() => setPage(page - 1)}
          onNext={() => setPage(page + 1)}
        />
      )}
    </TablePanel>
    {rejectTarget && (
      <RejectSellerDialog
        storeName={rejectTarget.storeName}
        onSubmit={handleReject}
        onClose={() => setRejectTarget(null)}
      />
    )}
    {confirmDialog}
    </>
  )
}

export default GetAllSellers
