import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiUsers } from 'react-icons/fi'
import {
  blockAdminUserThunk,
  getAdminUsersThunk,
  unblockAdminUserThunk
} from '@shared/redux/thunks/admin.thunk.js'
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

const GetAllUsers = () => {
  const [confirm, confirmDialog] = useConfirm()
  const dispatch = useDispatch()
  const { users, pagination, loading, error } = useSelector(state => state.admin)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  // Load only the users whose role is customer
  useEffect(() => {
    const params = { role: 'customer', page, limit: 10 }
    if (search) params.search = search

    dispatch(getAdminUsersThunk(params))
  }, [dispatch, page, search])

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [])

  // Blocking asks first; unblocking happens at once
  const handleChangeStatus = async user => {
    if (user.status === 'active') {
      const ok = await confirm({
        title: `Block ${user.name}?`,
        message: 'They will be logged out and cannot sign in until you unblock them.',
        confirmLabel: 'Block'
      })
      if (ok) {
        dispatch(blockAdminUserThunk(user._id))
      }
    } else {
      dispatch(unblockAdminUserThunk(user._id))
    }
  }

  const firstRow = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + users.length - 1

  return (
    <>
    <TablePanel
      icon={FiUsers}
      title='Customers'
      description='Everyone who has signed up to shop on ORLA'
      count={pagination?.totalUsers}
      countLabel={search ? 'Matching customers' : 'Total customers'}
    >
      <SearchBox onSearch={handleSearch} placeholder='Search by name or email' />

      {error && (
        <PanelError>{error}</PanelError>
      )}

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[540px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Customer</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Joined</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className={`divide-y divide-line transition-opacity duration-300 ${loading && users.length > 0 ? 'opacity-50' : ''}`}>
            {users.map(user => {
              const isActive = user.status === 'active'

              return (
                <tr key={user._id} className='transition-colors hover:bg-ivory/60'>
                  <td data-label='Customer' className='px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3.5'>
                      <span
                        className={`relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full font-display text-xs font-semibold tracking-wide ${
                          isActive ? 'bg-ink text-ivory' : 'bg-stone text-ink-soft'
                        }`}
                      >
                        <span aria-hidden='true'>{getInitials(user.name)}</span>
                        {user.profileImage?.url && (
                          // The photo covers the initials; if it fails to load it hides itself
                          <img
                            src={user.profileImage.url}
                            alt={user.name}
                            loading='lazy'
                            referrerPolicy='no-referrer'
                            onError={event => { event.currentTarget.style.display = 'none' }}
                            className={`absolute inset-0 size-full object-cover ${isActive ? '' : 'grayscale'}`}
                          />
                        )}
                      </span>
                      <div className='min-w-0'>
                        <p className='truncate font-medium'>{user.name}</p>
                        <p className='truncate text-[13px] text-ink-soft'>{user.email}</p>
                      </div>
                    </div>
                  </td>

                  <td data-label='Status' className='px-4 py-4 sm:px-6'>
                    <StatusPill pill={isActive ? 'bg-ok/10 text-ok' : 'bg-bad/10 text-bad'} dot={isActive ? 'bg-ok' : 'bg-bad'}>
                      {isActive ? 'Active' : 'Blocked'}
                    </StatusPill>
                  </td>

                  <td data-label='Joined' data-end className='whitespace-nowrap px-4 py-4 sm:px-6 text-ink-soft'>
                    {formatDate(user.createdAt)}
                  </td>

                  <td data-label='' className='px-4 py-4 sm:px-6 text-right'>
                    <button
                      type='button'
                      onClick={() => handleChangeStatus(user)}
                      disabled={loading}
                      className={`min-w-[88px] border px-4 py-2 text-xs font-semibold tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        isActive
                          ? 'border-bad/30 text-bad hover:border-bad hover:bg-bad hover:text-white'
                          : 'border-ok/30 text-ok hover:border-ok hover:bg-ok hover:text-white'
                      }`}
                    >
                      {isActive ? 'Block' : 'Unblock'}
                    </button>
                  </td>
                </tr>
              )
            })}

            {loading && users.length === 0 && (
              <TableSkeleton columns={['avatar', 'pill', 'line', 'button']} label='Loading customers…' />
            )}

            {!loading && !error && users.length === 0 && (
              <TableMessage colSpan={4} title={search ? 'No matching customers' : 'No customers yet'} hint={search ? 'Try another name or email.' : 'New sign-ups will appear here.'} />
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalUsers > 0 && (
        <Pagination
          firstRow={firstRow}
          lastRow={lastRow}
          total={pagination.totalUsers}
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

export default GetAllUsers
