import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiTruck } from 'react-icons/fi'
import {
  approveDeliveryThunk,
  getDeliveryPartnersThunk,
  getDeliveryStatsThunk,
  rejectDeliveryThunk,
  suspendDeliveryThunk
} from '@shared/redux/thunks/delivery.thunk.js'
import { selectPendingDeliveryCount } from '@shared/redux/slices/delivery.slice.js'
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
import { DELIVERY_STATUS_STYLES } from '../utils/deliveryStatus.js'

const FILTERS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Suspended', value: 'suspended' }
]

const GetAllDeliveryPartners = () => {
  const [confirm, confirmDialog] = useConfirm()
  const dispatch = useDispatch()
  const { partners, pagination, loading, error } = useSelector(state => state.delivery)
  const pendingCount = useSelector(selectPendingDeliveryCount)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [rejectTarget, setRejectTarget] = useState(null)

  useEffect(() => {
    dispatch(getDeliveryStatsThunk())
  }, [dispatch])

  useEffect(() => {
    const params = { page, limit: 10 }
    if (status) params.approvalStatus = status
    if (search) params.search = search
    dispatch(getDeliveryPartnersThunk(params))
  }, [dispatch, page, status, search])

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [])

  const handleFilter = value => {
    setStatus(value)
    setPage(1)
  }

  const handleApprove = partner => {
    dispatch(approveDeliveryThunk(partner._id)).then(() => {
      dispatch(getDeliveryStatsThunk())
    })
  }

  const handleReject = reason => {
    dispatch(
      rejectDeliveryThunk({ deliveryId: rejectTarget._id, reason })
    ).then(() => {
      dispatch(getDeliveryStatsThunk())
    })
    setRejectTarget(null)
  }

  const handleSuspend = async partner => {
    const ok = await confirm({
      title: `Suspend ${partner.fullName}?`,
      message: 'They will lose delivery panel access until restored.',
      confirmLabel: 'Suspend'
    })
    if (ok) {
      dispatch(suspendDeliveryThunk(partner._id)).then(() => {
        dispatch(getDeliveryStatsThunk())
      })
    }
  }

  const firstRow = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + partners.length - 1

  return (
    <>
      <TablePanel
        icon={FiTruck}
        title='Delivery partners'
        description='Review applications and manage delivery access'
        count={pagination?.totalPartners}
        countLabel={search ? 'Matching partners' : `${status || 'Total'} partners`}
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

        <SearchBox onSearch={handleSearch} placeholder='Search by name, phone or city' />

        {error && <PanelError>{error}</PanelError>}

        <div className='table-wrap overflow-x-auto'>
          <table className='stack-table w-full min-w-[640px] text-left text-sm'>
            <thead className='border-b border-line bg-ivory/70'>
              <tr>
                <th className={thClass}>Partner</th>
                <th className={thClass}>Account</th>
                <th className={thClass}>Vehicle</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Applied</th>
                <th className={`${thClass} text-right`}>Action</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-line transition-opacity duration-300 ${loading && partners.length > 0 ? 'opacity-50' : ''}`}>
              {partners.map(partner => {
                const style =
                  DELIVERY_STATUS_STYLES[partner.approvalStatus] ||
                  DELIVERY_STATUS_STYLES.suspended

                return (
                  <tr key={partner._id} className='transition-colors hover:bg-ivory/60'>
                    <td data-label='Partner' className='px-4 py-4 sm:px-6'>
                      <div className='flex items-center gap-3.5'>
                        <span
                          aria-hidden='true'
                          className='grid size-10 shrink-0 place-items-center rounded-full bg-ink font-display text-xs font-semibold text-ivory'
                        >
                          {getInitials(partner.fullName)}
                        </span>
                        <div className='min-w-0'>
                          <p className='truncate font-medium'>{partner.fullName}</p>
                          <p className='truncate text-[13px] text-ink-soft'>
                            {partner.phone} · {partner.city}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td data-label='Account' className='px-4 py-4 sm:px-6'>
                      <p className='truncate'>{partner.user?.name}</p>
                      <p className='truncate text-[13px] text-ink-soft'>{partner.user?.email}</p>
                    </td>
                    <td data-label='Vehicle' className='px-4 py-4 capitalize sm:px-6'>
                      {partner.vehicleType}
                      {partner.vehicleNumber ? (
                        <span className='block text-[13px] text-ink-soft'>{partner.vehicleNumber}</span>
                      ) : null}
                    </td>
                    <td data-label='Status' className='px-4 py-4 sm:px-6'>
                      <StatusPill {...style} className='capitalize'>
                        {partner.approvalStatus}
                      </StatusPill>
                    </td>
                    <td data-label='Applied' className='whitespace-nowrap px-4 py-4 text-ink-soft sm:px-6'>
                      {formatDate(partner.createdAt)}
                      {partner.approvalStatus === 'pending' && partner.resubmittedAt && (
                        <span className='block text-xs font-medium text-warn'>
                          Sent again {formatDate(partner.resubmittedAt)}
                        </span>
                      )}
                      {partner.rejectionReason && partner.approvalStatus === 'rejected' && (
                        <span className='mt-1 block max-w-[220px] truncate text-xs text-bad'>
                          {partner.rejectionReason}
                        </span>
                      )}
                    </td>
                    <td data-label='' className='px-4 py-4 text-right sm:px-6'>
                      <div className='flex flex-wrap justify-end gap-2'>
                        {partner.approvalStatus === 'pending' && (
                          <>
                            <button
                              type='button'
                              onClick={() => setRejectTarget(partner)}
                              disabled={loading}
                              className='min-w-[80px] border border-bad/30 px-4 py-2 text-xs font-semibold tracking-wide text-bad transition-colors hover:border-bad hover:bg-bad hover:text-white disabled:opacity-50'
                            >
                              Reject
                            </button>
                            <button
                              type='button'
                              onClick={() => handleApprove(partner)}
                              disabled={loading}
                              className='min-w-[80px] border border-ok/30 px-4 py-2 text-xs font-semibold tracking-wide text-ok transition-colors hover:border-ok hover:bg-ok hover:text-white disabled:opacity-50'
                            >
                              Approve
                            </button>
                          </>
                        )}
                        {partner.approvalStatus === 'approved' && (
                          <button
                            type='button'
                            onClick={() => handleSuspend(partner)}
                            disabled={loading}
                            className='min-w-[88px] border border-bad/30 px-4 py-2 text-xs font-semibold tracking-wide text-bad transition-colors hover:border-bad hover:bg-bad hover:text-white disabled:opacity-50'
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}

              {loading && partners.length === 0 && (
                <TableSkeleton
                  columns={['avatar', 'text', 'text', 'pill', 'line', 'button']}
                  label='Loading delivery partners…'
                />
              )}

              {!loading && !error && partners.length === 0 && (
                <TableMessage
                  colSpan={6}
                  title='No delivery partners found'
                  hint={
                    search
                      ? 'Try another name, phone or city.'
                      : status
                        ? `There are no ${status} partners.`
                        : 'Delivery applications will appear here.'
                  }
                />
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPartners > 0 && (
          <Pagination
            firstRow={firstRow}
            lastRow={lastRow}
            total={pagination.totalPartners}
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
          storeName={rejectTarget.fullName}
          onSubmit={handleReject}
          onClose={() => setRejectTarget(null)}
        />
      )}
      {confirmDialog}
    </>
  )
}

export default GetAllDeliveryPartners
