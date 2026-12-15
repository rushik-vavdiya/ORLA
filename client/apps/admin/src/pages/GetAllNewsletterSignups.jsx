import { useEffect, useState } from 'react'
import { FiSend } from 'react-icons/fi'
import { getNewsletterSignups } from '@shared/api/newsletter.api.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import usePagedRows from '@shared/components/panel/usePagedRows.js'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDateTime } from '@shared/utils/format.js'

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

  const { pageRows, pagination } = usePagedRows(signups)

  return (
    <TablePanel
      icon={FiSend}
      title='Newsletter signups'
      description='Email addresses submitted through the site footer'
      count={signups.length}
      countLabel='Total signups'
    >
      {error && (
        <PanelError>{error}</PanelError>
      )}

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[560px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>
                Email address
              </th>
              <th className={thClass}>
                Signed up
              </th>
            </tr>
          </thead>
          <tbody className='divide-y divide-line'>
            {pageRows.map(signup => (
              <tr key={signup._id} className='transition-colors hover:bg-ivory/60'>
                <td data-label='Email address' className='px-4 py-4 font-medium sm:px-6'>{signup.email}</td>
                <td data-label='Signed up' className='whitespace-nowrap px-4 py-4 text-ink-soft sm:px-6'>
                  {formatDateTime(signup.createdAt)}
                </td>
              </tr>
            ))}

            {loading && signups.length === 0 && (
              <TableMessage colSpan={2}>Loading newsletter signups…</TableMessage>
            )}

            {!loading && !error && signups.length === 0 && (
              <TableMessage colSpan={2} title='No newsletter signups yet' hint='Footer subscriptions will appear here.' />
            )}
          </tbody>
        </table>
      </div>

      {pagination.total > 0 && <Pagination {...pagination} />}
    </TablePanel>
  )
}

export default GetAllNewsletterSignups
