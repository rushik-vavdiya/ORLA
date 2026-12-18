import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getFollowedStores, unfollowSeller } from '@shared/api/seller.api.js'
import { resizedImage } from '@shared/utils/image.js'

const Following = () => {
  const [stores, setStores] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState('')

  useEffect(() => {
    let isCurrentRequest = true

    getFollowedStores()
      .then(response => {
        if (isCurrentRequest) setStores(response.data.data.stores)
      })
      .catch(requestError => {
        if (isCurrentRequest) {
          setError(requestError.response?.data?.message || 'Unable to load followed stores.')
        }
      })
      .finally(() => {
        if (isCurrentRequest) setLoading(false)
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  const handleUnfollow = async sellerId => {
    setUpdatingId(sellerId)
    setError('')
    try {
      await unfollowSeller(sellerId)
      setStores(current => current.filter(store => store._id !== sellerId))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to unfollow this store.')
    } finally {
      setUpdatingId('')
    }
  }

  return (
    <div className='grid gap-6'>
      <header className='pb-1'>
        <h2 className='font-display text-[clamp(24px,2.8vw,34px)] font-semibold leading-tight tracking-[-0.03em]'>
          Followed stores
        </h2>
        <p className='mt-2 text-sm text-ink-soft'>Stores you follow, all in one place.</p>
      </header>

      {error && <p role='alert' className='rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{error}</p>}

      {loading ? (
        <p role='status' className='py-8 text-sm text-ink-soft'>Loading followed stores…</p>
      ) : stores.length === 0 ? (
        <div className='rounded-2xl border border-line bg-white p-8 text-center'>
          <p className='text-sm text-ink-soft'>You are not following any stores yet.</p>
          <Link to='/collection' className='mt-4 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory hover:bg-clay'>
            Explore stores
          </Link>
        </div>
      ) : (
        <ul className='grid gap-4 sm:grid-cols-2'>
          {stores.map(store => (
            <li key={store._id} className='flex items-center gap-4 rounded-2xl border border-line bg-white p-4'>
              {store.logo?.url ? (
                <img
                  src={resizedImage(store.logo.url, 120)}
                  alt=''
                  className='size-16 shrink-0 rounded-full object-cover'
                />
              ) : (
                <span aria-hidden='true' className='grid size-16 shrink-0 place-items-center rounded-full bg-ivory font-display text-xl font-semibold'>
                  {store.storeName?.[0]?.toUpperCase() || '?'}
                </span>
              )}
              <div className='min-w-0 flex-1'>
                <Link to={`/sellers/${store.storeSlug}`} className='truncate text-sm font-semibold hover:underline'>
                  {store.storeName}
                </Link>
                <p className='mt-1 text-xs text-ink-soft'>
                  {store.followerCount ?? 0} followers
                  {store.storeAddress?.city ? ` · ${store.storeAddress.city}` : ''}
                </p>
                <div className='mt-3 flex flex-wrap gap-3'>
                  <Link to={`/sellers/${store.storeSlug}`} className='text-xs font-semibold underline underline-offset-4'>
                    Visit store
                  </Link>
                  <button
                    type='button'
                    onClick={() => handleUnfollow(store._id)}
                    disabled={updatingId === store._id}
                    className='text-xs font-semibold text-ink-soft underline underline-offset-4 hover:text-ink disabled:opacity-50'
                  >
                    {updatingId === store._id ? 'Updating…' : 'Unfollow'}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default Following
