import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiBriefcase } from 'react-icons/fi'
import {
  approveSellerThunk,
  getSellersThunk,
  rejectSellerThunk,
  suspendSellerThunk
} from '@shared/redux/thunks/seller.thunk.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate, getInitials } from '@shared/utils/format.js'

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

const GetAllSellers = () => {
  const [confirm, confirmDialog] = useConfirm()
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

  const handleReject = async seller => {
    const ok = await confirm({
      title: 'Reject this application?',
      message: `${seller.storeName} will be told their application was rejected.`,
      confirmLabel: 'Reject'
    })
    if (ok) {
      dispatch(rejectSellerThunk(seller._id))
    }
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
      countLabel={`${status || 'Total'} sellers`}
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

          <tbody className='divide-y divide-line'>
            {sellers.map(seller => {
              const style = STATUS_STYLES[seller.approvalStatus] || STATUS_STYLES.suspended

              return (
                <tr key={seller._id} className='transition-colors hover:bg-ivory/60'>
                  <td data-label='Store' className='px-4 py-4 sm:px-6'>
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

                  <td data-label='Owner' className='px-4 py-4 sm:px-6'>
                    <p className='truncate'>{seller.user?.name}</p>
                    <p className='truncate text-[13px] text-ink-soft'>{seller.user?.email}</p>
                  </td>

                  <td data-label='Status' data-end className='px-4 py-4 sm:px-6'>
                    <StatusPill {...style} className='capitalize'>{seller.approvalStatus}</StatusPill>
                  </td>

                  <td data-label='Applied' className='whitespace-nowrap px-4 py-4 text-ink-soft sm:px-6'>
                    {formatDate(seller.createdAt)}
                  </td>

                  <td data-label='' className='px-4 py-4 text-right sm:px-6'>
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
              <TableMessage colSpan={5}>Loading sellers…</TableMessage>
            )}

            {!loading && !error && sellers.length === 0 && (
              <TableMessage colSpan={5} title='No sellers found' hint={status ? `There are no ${status} sellers.` : 'Seller applications will appear here.'} />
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
    {confirmDialog}
    </>
  )
}

export default GetAllSellers
