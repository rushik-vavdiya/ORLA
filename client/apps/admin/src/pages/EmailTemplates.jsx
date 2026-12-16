import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiImage, FiMail } from 'react-icons/fi'
import {
  deleteEmailTemplate,
  getEmailTemplates,
  sendEmailTemplate,
  sendTestEmail
} from '@shared/api/emailTemplates.api.js'
import { getNewsletterSignups } from '@shared/api/newsletter.api.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import { formatDate } from '@shared/utils/format.js'
import SendEmailDialog from '../components/SendEmailDialog.jsx'
import { EMAIL_STARTERS } from '../utils/emailStarters.js'

const buttonClass =
  'inline-flex min-h-10 items-center justify-center border border-line px-4 text-xs font-semibold tracking-wide transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50'

const errorText = error => error.response?.data?.message || error.message || 'Request failed'

const EmailTemplates = () => {
  const [confirm, confirmDialog] = useConfirm()
  const [templates, setTemplates] = useState([])
  const [subscribers, setSubscribers] = useState([]) // email addresses, each once
  const [sendTarget, setSendTarget] = useState(null) // the template being sent
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('') // the template being sent or deleted
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    Promise.all([getEmailTemplates(), getNewsletterSignups()])
      .then(([templateResponse, signupResponse]) => {
        if (!active) return
        setTemplates(templateResponse.data.data)
        setSubscribers([...new Set(signupResponse.data.data.map(signup => signup.email.trim().toLowerCase()))])
      })
      .catch(requestError => {
        if (active) setError(errorText(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Runs one request for a template and shows how it went
  const run = async (template, request) => {
    setBusyId(template._id)
    setError('')
    setNotice('')

    try {
      const response = await request()
      setNotice(response.data.message)
      return true
    } catch (requestError) {
      setError(errorText(requestError))
      return false
    } finally {
      setBusyId('')
    }
  }

  // emails is undefined when the template goes to all subscribers
  const handleSend = async emails => {
    const template = sendTarget
    setSendTarget(null)

    const sent = await run(template, () => sendEmailTemplate(template._id, emails))
    if (sent) {
      setTemplates(current =>
        current.map(item => (item._id === template._id ? { ...item, lastSentAt: new Date().toISOString() } : item))
      )
    }
  }

  const handleDelete = async template => {
    const ok = await confirm({
      title: `Delete "${template.name}"?`,
      message: 'This removes the template. Emails already sent are not affected.',
      confirmLabel: 'Delete'
    })
    if (!ok) return

    const deleted = await run(template, () => deleteEmailTemplate(template._id))
    if (deleted) setTemplates(current => current.filter(item => item._id !== template._id))
  }

  return (
    <>
      <TablePanel
        icon={FiMail}
        title='Email templates'
        description='Design emails and send them to your newsletter subscribers'
        count={templates.length}
        countLabel='Templates'
      >
        <div className='border-b border-line bg-ivory/50 px-4 py-4 sm:px-6'>
          <h3 className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Start a new template</h3>
          <div className='mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
            {EMAIL_STARTERS.map(starter => (
              <Link
                key={starter.key}
                to={`new?start=${starter.key}`}
                className='border border-line bg-white p-4 transition-colors hover:border-ink'
              >
                <span className='block text-sm font-semibold'>{starter.label}</span>
                <span className='mt-1 block text-xs text-ink-soft'>{starter.hint}</span>
              </Link>
            ))}
          </div>
        </div>

        {error && <p role='alert' className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>{error}</p>}
        {notice && <p role='status' className='border-b border-ok/20 bg-ok/5 px-6 py-3 text-sm text-ok'>{notice}</p>}

        {loading && <p role='status' className='px-6 py-16 text-center text-sm text-ink-soft'>Loading templates…</p>}

        {!loading && !error && templates.length === 0 && (
          <div className='px-6 py-16 text-center'>
            <p className='font-medium'>No saved templates yet</p>
            <p className='mt-1 text-sm text-ink-soft'>Pick a starting point above.</p>
          </div>
        )}

        {templates.length > 0 && (
          <ul className='grid gap-5 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3'>
            {templates.map(template => {
              const busy = busyId === template._id
              const cover = template.images?.[0]

              return (
                <li key={template._id} className='flex flex-col border border-line bg-white'>
                  {cover ? (
                    <img src={cover.url} alt={cover.alt} loading='lazy' className='aspect-[16/9] w-full bg-stone object-cover' />
                  ) : (
                    <div className='grid aspect-[16/9] w-full place-items-center bg-stone text-ink-soft'>
                      <span className='flex flex-col items-center gap-2 text-xs'>
                        <FiImage aria-hidden='true' className='size-6' />
                        No image added
                      </span>
                    </div>
                  )}

                  <div className='flex flex-1 flex-col gap-1 p-4'>
                    <p className='truncate font-semibold'>{template.name}</p>
                    <p className='truncate text-sm text-ink-soft'>{template.subject}</p>
                    <p className='mt-1 text-xs text-ink-soft'>
                      {template.lastSentAt ? `Last sent ${formatDate(template.lastSentAt)}` : 'Not sent yet'}
                    </p>

                    <div className='mt-auto flex flex-wrap gap-2 pt-4'>
                      <Link to={template._id} className={buttonClass}>Edit</Link>
                      <button type='button' disabled={busyId !== ''} onClick={() => run(template, () => sendTestEmail(template._id))} className={buttonClass}>
                        Test to me
                      </button>
                      <button type='button' disabled={busyId !== ''} onClick={() => setSendTarget(template)} className={`${buttonClass} !border-ink bg-ink text-ivory hover:bg-clay`}>
                        {busy ? 'Working…' : 'Send'}
                      </button>
                      <button type='button' disabled={busyId !== ''} onClick={() => handleDelete(template)} className={`${buttonClass} ml-auto text-bad hover:!border-bad`}>
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </TablePanel>
      {sendTarget && (
        <SendEmailDialog
          template={sendTarget}
          subscribers={subscribers}
          onSend={handleSend}
          onClose={() => setSendTarget(null)}
        />
      )}
      {confirmDialog}
    </>
  )
}

export default EmailTemplates
