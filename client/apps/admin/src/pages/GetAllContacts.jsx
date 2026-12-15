import { useEffect, useState } from 'react'
import { FiMail } from 'react-icons/fi'
import { getContactMessages } from '@shared/api/contact.api.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import usePagedRows from '@shared/components/panel/usePagedRows.js'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDateTime } from '@shared/utils/format.js'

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

  const { pageRows, pagination } = usePagedRows(contacts)

  return (
    <TablePanel
      icon={FiMail}
      title='Contact messages'
      description='Messages submitted through the Contact page'
      count={contacts.length}
      countLabel='Total messages'
    >
      {error && (
        <PanelError>{error}</PanelError>
      )}

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[760px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>
                Sender
              </th>
              <th className={thClass}>
                Topic
              </th>
              <th className={thClass}>
                Message
              </th>
              <th className={thClass}>
                Received
              </th>
            </tr>
          </thead>
          <tbody className='divide-y divide-line'>
            {pageRows.map(contact => (
              <tr key={contact._id} className='align-top transition-colors hover:bg-ivory/60'>
                <td data-label='Sender' className='px-4 py-4 sm:px-6'>
                  <p className='font-medium'>{contact.name}</p>
                  <a
                    href={`mailto:${contact.email}`}
                    className='break-all text-[13px] text-ink-soft hover:text-clay'
                  >
                    {contact.email}
                  </a>
                  {contact.whatsappNumber && (
                    <p className='mt-1 text-[13px] text-ink-soft'>
                      WhatsApp: {contact.whatsappNumber}
                    </p>
                  )}
                </td>
                <td data-label='Topic' className='px-4 py-4 sm:px-6'>
                  <span className='inline-flex rounded-full bg-stone px-3 py-1 text-xs'>
                    {contact.about}
                  </span>
                </td>
                <td data-label='Message' data-wide className='max-w-lg px-4 py-4 sm:px-6'>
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
                <td data-label='Received' className='whitespace-nowrap px-4 py-4 text-ink-soft sm:px-6'>
                  {formatDateTime(contact.createdAt)}
                </td>
              </tr>
            ))}

            {loading && contacts.length === 0 && (
              <TableMessage colSpan={4}>Loading contact messages…</TableMessage>
            )}

            {!loading && !error && contacts.length === 0 && (
              <TableMessage colSpan={4} title='No contact messages yet' hint='Messages submitted by customers will appear here.' />
            )}
          </tbody>
        </table>
      </div>

      {pagination.total > 0 && <Pagination {...pagination} />}
    </TablePanel>
  )
}

export default GetAllContacts
