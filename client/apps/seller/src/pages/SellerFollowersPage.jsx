import { useCallback, useEffect, useState } from 'react'
import { FiUsers } from 'react-icons/fi'
import { getMySellerFollowers } from '@shared/api/seller.api.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import { getInitials } from '@shared/utils/format.js'

const PAGE_SIZE = 20

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Could not load followers. Please try again.'

const SellerFollowersPage = () => {
  const [followers, setFollowers] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getMySellerFollowers({ page, limit: PAGE_SIZE, search: search || undefined })
      .then(response => {
        if (!active) return
        setError('')
        setFollowers(response.data.data.followers)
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
  }, [page, search, reloadKey])

  const handleSearch = useCallback(value => {
    setLoading(true)
    setFollowers([])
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
    setFollowers([])
    setPagination(null)
    setPage(nextPage)
  }

  return (
    <TablePanel
      icon={FiUsers}
      title='Followers'
      description='People following your store'
      count={pagination?.totalFollowers}
      countLabel={search ? 'Matching followers' : 'Total followers'}
    >
      <SearchBox onSearch={handleSearch} placeholder='Search followers by name' />

      {error && (
        <div role='alert' className='flex flex-wrap items-center justify-between gap-3 border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>
          <span>{error}</span>
          <button type='button' onClick={retry} className='font-semibold underline underline-offset-4'>Try again</button>
        </div>
      )}

      <div className='border-b border-line bg-ivory/40 px-5 py-3 text-xs text-ink-soft'>
        Followers manage their follow status from their own accounts.
      </div>

      <ul className='divide-y divide-line'>
        {followers.map(follower => (
          <li key={follower._id} className='flex items-center gap-3 px-5 py-4'>
            <span className='grid size-10 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-ivory'>
              {getInitials(follower.name || '')}
            </span>
            <p className='min-w-0 truncate text-sm font-medium'>{follower.name || 'ORLA customer'}</p>
          </li>
        ))}

        {loading && followers.length === 0 && (
          <li role='status' className='px-6 py-16 text-center text-sm text-ink-soft'>Loading followers…</li>
        )}

        {!loading && !error && followers.length === 0 && (
          <li className='px-6 py-16 text-center'>
            <p className='font-medium'>{search ? 'No matching followers' : 'No followers yet'}</p>
            <p className='mt-1 text-sm text-ink-soft'>{search ? 'Try another name.' : 'Customers who follow your store will appear here.'}</p>
          </li>
        )}
      </ul>

      {pagination && pagination.totalFollowers > 0 && (
        <Pagination
          firstRow={(pagination.page - 1) * pagination.limit + 1}
          lastRow={(pagination.page - 1) * pagination.limit + followers.length}
          total={pagination.totalFollowers}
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

export default SellerFollowersPage
