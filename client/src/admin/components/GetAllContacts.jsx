import { useEffect, useState } from 'react'
import { FiMail } from 'react-icons/fi'
import { getContactMessages } from '../../features/contact/redux/contact.api.js'

const formatDate = date =>
  new Date(date).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

const GetAllContacts = () => {
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isCurrentRequest = true

    getContactMessages()
      .then(response => {
        if (isCurrentRequest) setContacts(response.data.data)
      })
      .catch(requestError => {
        if (isCurrentRequest) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load contact messages.'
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
            <FiMail aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h1 className='font-display text-lg font-semibold tracking-[-0.02em]'>
              Contact messages
            </h1>
            <p className='text-sm text-ink-soft'>Messages submitted through the Contact page</p>
          </div>
        </div>
        <div className='border border-line bg-ivory px-4 py-2 text-right'>
          <p className='font-display text-xl font-semibold leading-none'>{contacts.length}</p>
          <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
            Total messages
          </p>
        </div>
      </header>

      {error && (
        <p role='alert' className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      <div className='overflow-x-auto'>
        <table className='w-full min-w-[760px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className='px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'>
                Sender
              </th>
              <th className='px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'>
                Topic
              </th>
              <th className='px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'>
                Message
              </th>
              <th className='px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'>
                Received
              </th>
            </tr>
          </thead>
          <tbody className='divide-y divide-line'>
            {contacts.map(contact => (
              <tr key={contact._id} className='align-top transition-colors hover:bg-ivory/60'>
                <td className='px-4 py-4 sm:px-6'>
                  <p className='font-medium'>{contact.name}</p>
                  <a
                    href={`mailto:${contact.email}`}
                    className='break-all text-[13px] text-ink-soft hover:text-clay'
                  >
                    {contact.email}
                  </a>
                </td>
                <td className='px-4 py-4 sm:px-6'>
                  <span className='inline-flex rounded-full bg-stone px-3 py-1 text-xs'>
                    {contact.about}
                  </span>
                </td>
                <td className='max-w-lg px-4 py-4 sm:px-6'>
                  <details>
                    <summary className='max-w-sm cursor-pointer text-ink-soft'>
                      {contact.message.length > 100
                        ? `${contact.message.slice(0, 100)}…`
                        : contact.message}
                    </summary>
                    <p className='mt-3 whitespace-pre-wrap text-sm leading-6 text-ink-soft'>
                      {contact.message}
                    </p>
                  </details>
                </td>
                <td className='whitespace-nowrap px-4 py-4 text-ink-soft sm:px-6'>
                  {formatDate(contact.createdAt)}
                </td>
              </tr>
            ))}

            {loading && contacts.length === 0 && (
              <tr>
                <td colSpan={4} className='px-6 py-16 text-center text-ink-soft'>
                  Loading contact messages…
                </td>
              </tr>
            )}

            {!loading && !error && contacts.length === 0 && (
              <tr>
                <td colSpan={4} className='px-6 py-16 text-center'>
                  <p className='font-medium'>No contact messages yet</p>
                  <p className='mt-1 text-sm text-ink-soft'>
                    Messages submitted by customers will appear here.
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

export default GetAllContacts
