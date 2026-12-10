import { useEffect, useState } from 'react'
import { FiSend } from 'react-icons/fi'
import { getNewsletterSignups } from '../../features/newsletter/redux/newsletter.api.js'

const formatDate = date =>
  new Date(date).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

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

  return (
    <section className='overflow-hidden border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'>
      <header className='flex flex-wrap items-center justify-between gap-4 border-b border-line px-4 py-5 sm:px-6'>
        <div className='flex items-center gap-4'>
          <span className='grid size-11 place-items-center bg-clay/10 text-clay'>
            <FiSend aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h1 className='font-display text-lg font-semibold tracking-[-0.02em]'>
              Newsletter signups
            </h1>
            <p className='text-sm text-ink-soft'>Email addresses submitted through the site footer</p>
          </div>
        </div>
        <div className='border border-line bg-ivory px-4 py-2 text-right'>
          <p className='font-display text-xl font-semibold leading-none'>{signups.length}</p>
          <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
            Total signups
          </p>
        </div>
      </header>

      {error && (
        <p role='alert' className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      <div className='overflow-x-auto'>
        <table className='w-full min-w-[560px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className='px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'>
                Email address
              </th>
              <th className='px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'>
                Signed up
              </th>
            </tr>
          </thead>
          <tbody className='divide-y divide-line'>
            {signups.map(signup => (
              <tr key={signup._id} className='transition-colors hover:bg-ivory/60'>
                <td className='px-4 py-4 font-medium sm:px-6'>{signup.email}</td>
                <td className='whitespace-nowrap px-4 py-4 text-ink-soft sm:px-6'>
                  {formatDate(signup.createdAt)}
                </td>
              </tr>
            ))}

            {loading && signups.length === 0 && (
              <tr>
                <td colSpan={2} className='px-6 py-16 text-center text-ink-soft'>
                  Loading newsletter signups…
                </td>
              </tr>
            )}

            {!loading && !error && signups.length === 0 && (
              <tr>
                <td colSpan={2} className='px-6 py-16 text-center'>
                  <p className='font-medium'>No newsletter signups yet</p>
                  <p className='mt-1 text-sm text-ink-soft'>
                    Footer subscriptions will appear here.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default GetAllNewsletterSignups
