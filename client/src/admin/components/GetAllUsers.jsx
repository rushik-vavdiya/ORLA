import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiChevronLeft, FiChevronRight, FiUsers } from 'react-icons/fi'
import {
  blockAdminUserThunk,
  getAdminUsersThunk,
  unblockAdminUserThunk
} from '../../features/admin/redux/admin.thunk.js'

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
  'px-4 py-3.5 sm:px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'

const GetAllUsers = () => {
  const dispatch = useDispatch()
  const { users, pagination, loading, error } = useSelector(state => state.admin)
  const [page, setPage] = useState(1)

  // Load only the users whose role is customer
  useEffect(() => {
    dispatch(getAdminUsersThunk({ role: 'customer', page, limit: 10 }))
  }, [dispatch, page])

  // Blocking asks first; unblocking happens at once
  const handleChangeStatus = user => {
    if (user.status === 'active') {
      if (window.confirm(`Block ${user.name}? They will be logged out.`)) {
        dispatch(blockAdminUserThunk(user._id))
      }
    } else {
      dispatch(unblockAdminUserThunk(user._id))
    }
  }

  const firstRow = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + users.length - 1

  return (
    <section className='overflow-hidden border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'>
      <header className='flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-5'>
        <div className='flex items-center gap-4'>
          <span className='grid size-11 place-items-center bg-clay/10 text-clay'>
            <FiUsers aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h2 className='font-display text-lg font-semibold tracking-[-0.02em]'>
              Customers
            </h2>
            <p className='text-sm text-ink-soft'>
              Everyone who has signed up to shop on ORLA
            </p>
          </div>
        </div>

        {pagination && (
          <div className='border border-line bg-ivory px-4 py-2 text-right'>
            <p className='font-display text-xl font-semibold leading-none'>
              {pagination.totalUsers}
            </p>
            <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
              Total customers
            </p>
          </div>
        )}
      </header>

      {error && (
        <p className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      <div className='overflow-x-auto'>
        <table className='w-full min-w-[540px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Customer</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Joined</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className='divide-y divide-line'>
            {users.map(user => {
              const isActive = user.status === 'active'

              return (
                <tr key={user._id} className='transition-colors hover:bg-ivory/60'>
                  <td className='px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3.5'>
                      <span
                        aria-hidden='true'
                        className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-xs font-semibold tracking-wide ${
                          isActive ? 'bg-ink text-ivory' : 'bg-stone text-ink-soft'
                        }`}
                      >
                        {getInitials(user.name)}
                      </span>
                      <div className='min-w-0'>
                        <p className='truncate font-medium'>{user.name}</p>
                        <p className='truncate text-[13px] text-ink-soft'>{user.email}</p>
                      </div>
                    </div>
                  </td>

                  <td className='px-4 py-4 sm:px-6'>
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
                        isActive ? 'bg-ok/10 text-ok' : 'bg-bad/10 text-bad'
                      }`}
                    >
                      <span
                        aria-hidden='true'
                        className={`size-1.5 rounded-full ${isActive ? 'bg-ok' : 'bg-bad'}`}
                      />
                      {isActive ? 'Active' : 'Blocked'}
                    </span>
                  </td>

                  <td className='whitespace-nowrap px-4 py-4 sm:px-6 text-ink-soft'>
                    {formatDate(user.createdAt)}
                  </td>

                  <td className='px-4 py-4 sm:px-6 text-right'>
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
              <tr>
                <td colSpan={4} className='px-6 py-16 text-center text-ink-soft'>
                  Loading customers…
                </td>
              </tr>
            )}

            {!loading && !error && users.length === 0 && (
              <tr>
                <td colSpan={4} className='px-6 py-16 text-center'>
                  <p className='font-medium'>No customers yet</p>
                  <p className='mt-1 text-sm text-ink-soft'>New sign-ups will appear here.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalUsers > 0 && (
        <footer className='flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ivory/40 px-4 py-4 sm:px-6 text-sm'>
          <p className='text-ink-soft'>
            Showing <span className='font-medium text-ink'>{firstRow}–{lastRow}</span> of{' '}
            <span className='font-medium text-ink'>{pagination.totalUsers}</span>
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

export default GetAllUsers
