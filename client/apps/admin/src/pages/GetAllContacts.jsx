import { useCallback, useEffect, useState } from 'react'
import { FiMail } from 'react-icons/fi'
import { getContactMessages } from '@shared/api/contact.api.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import usePagedRows from '@shared/components/panel/usePagedRows.js'
import filterRows from '@shared/utils/filterRows.js'
import ContactBoard from '../components/ContactBoard.jsx'
import ReplyDialog from '../components/ReplyDialog.jsx'
import { CONTACTS_CHANGED } from '../hooks/useUnansweredContacts.js'

const GetAllContacts = () => {
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [replyTo, setReplyTo] = useState(null) // the message being answered
  const [notice, setNotice] = useState('')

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

  const [search, setSearch] = useState('')
  const matches = filterRows(contacts, search, contact => [contact.name, contact.email, contact.whatsappNumber, contact.about, contact.message])
  // Answered messages go to the end; each group stays newest first
  const ordered = [...matches].sort((a, b) => Boolean(a.repliedAt) - Boolean(b.repliedAt))
  const { pageRows, pagination, setPage } = usePagedRows(ordered)

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [setPage])

  // Swap in the saved message, so its card shows "Replied"
  const handleSent = (contact, text) => {
    setContacts(current => current.map(item => (item._id === contact._id ? contact : item)))
    setReplyTo(null)
    setNotice(text)
    window.dispatchEvent(new Event(CONTACTS_CHANGED))
  }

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

      <SearchBox onSearch={handleSearch} placeholder='Search by name, email, topic or message' />

      <ContactBoard contacts={pageRows} onReply={setReplyTo} />

      {notice && <p role='status' className='mx-4 mb-4 border border-ok/20 bg-ok/5 px-3 py-2 text-sm text-ok sm:mx-6'>{notice}</p>}

      {loading && contacts.length === 0 && (
        <p role='status' className='px-6 py-16 text-center text-sm text-ink-soft'>Loading contact messages…</p>
      )}

      {!loading && !error && contacts.length === 0 && (
        <p className='px-6 py-16 text-center text-sm text-ink-soft'>No contact messages yet.</p>
      )}

      {search && contacts.length > 0 && matches.length === 0 && (
        <p className='px-6 py-16 text-center text-sm text-ink-soft'>Nothing matches your search.</p>
      )}

      {pagination.total > 0 && <Pagination {...pagination} />}

      {replyTo && (
        <ReplyDialog contact={replyTo} onSent={handleSent} onClose={() => setReplyTo(null)} />
      )}
    </TablePanel>
  )
}

export default GetAllContacts
