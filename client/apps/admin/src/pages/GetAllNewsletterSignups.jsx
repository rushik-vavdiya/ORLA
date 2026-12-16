import { useCallback, useEffect, useState } from 'react'
import { FiClock, FiUserPlus, FiUsers } from 'react-icons/fi'
import { getNewsletterSignups } from '@shared/api/newsletter.api.js'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import usePagedRows from '@shared/components/panel/usePagedRows.js'
import filterRows from '@shared/utils/filterRows.js'
import { formatDateTime } from '@shared/utils/format.js'
import NewsletterSender from '../components/NewsletterSender.jsx'
import SignupBoard from '../components/SignupBoard.jsx'

// Signed up within the last 30 days
const isRecent = date => Date.now() - new Date(date) < 30 * 24 * 60 * 60 * 1000

const GetAllNewsletterSignups = () => {
  const [signups, setSignups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let isCurrentRequest = true

    getNewsletterSignups()
      .then(response => {
        if (isCurrentRequest) setSignups(response.data.data)
      })
      .catch(requestError => {
        if (isCurrentRequest) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load newsletter signups.'
          )
        }
      })
      .finally(() => {
        if (isCurrentRequest) setLoading(false)
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  const [search, setSearch] = useState('')
  const matches = filterRows(signups, search, signup => [signup.email])
  const { pageRows, pagination, setPage } = usePagedRows(matches, 30)

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [setPage])

  // Every address once, however often it was signed up
  const subscribers = [...new Set(signups.map(signup => signup.email.trim().toLowerCase()))]

  const newThisMonth = signups.filter(signup => isRecent(signup.createdAt)).length
  const latest = signups.length
    ? formatDateTime(Math.max(...signups.map(signup => new Date(signup.createdAt))))
    : '—'

  const stats = [
    { label: 'Subscribers', value: subscribers.length, icon: FiUsers },
    { label: 'New in 30 days', value: newThisMonth, icon: FiUserPlus },
    { label: 'Latest signup', value: latest, icon: FiClock }
  ]

  return (
    <div className='grid gap-6'>
      {error && <PanelError>{error}</PanelError>}

      <dl className='grid gap-4 sm:grid-cols-3'>
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className='flex items-center gap-4 border border-line bg-white p-5'>
            <span className='grid size-12 shrink-0 place-items-center rounded-full bg-clay/10 text-clay'>
              <Icon aria-hidden='true' className='size-5' />
            </span>
            <div className='min-w-0'>
              <dt className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>{label}</dt>
              <dd className='mt-1 font-display text-xl font-semibold'>{loading ? '…' : value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <NewsletterSender subscribers={subscribers} />

      <section aria-labelledby='subscribers-title' className='overflow-hidden border border-line bg-white'>
        <header className='px-4 pt-5 sm:px-6'>
          <h2 id='subscribers-title' className='font-display text-lg font-semibold'>Subscribers</h2>
          <p className='text-sm text-ink-soft'>Email addresses submitted through the site footer</p>
        </header>

        <SearchBox onSearch={handleSearch} placeholder='Search by email address' />

        <SignupBoard signups={pageRows} />

        {loading && signups.length === 0 && (
          <p role='status' className='px-6 py-16 text-center text-sm text-ink-soft'>Loading newsletter signups…</p>
        )}

        {!loading && !error && signups.length === 0 && (
          <p className='px-6 py-16 text-center text-sm text-ink-soft'>No newsletter signups yet.</p>
        )}

        {search && signups.length > 0 && matches.length === 0 && (
          <p className='px-6 py-16 text-center text-sm text-ink-soft'>Nothing matches your search.</p>
        )}

        {pagination.total > 0 && <Pagination {...pagination} />}
      </section>
    </div>
  )
}

export default GetAllNewsletterSignups
