import Loader from '@shared/components/common/Loader.jsx'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiMail, FiMonitor, FiSend, FiSmartphone } from 'react-icons/fi'
import {
  getEmailTemplates,
  previewEmail,
  sendEmailTemplate,
  sendTestEmail
} from '@shared/api/emailTemplates.api.js'
import SendEmailDialog from './SendEmailDialog.jsx'

const buttonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 border px-5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const errorText = error => error.response?.data?.message || error.message || 'Request failed'

// The preview request accepts only these fields of a saved template
const previewFields = template => ({
  subject: template.subject,
  heading: template.heading,
  message: template.message,
  images: template.images.map(image => ({ url: image.url, alt: image.alt })),
  buttonText: template.buttonText,
  buttonUrl: template.buttonUrl
})

// Sends one of the saved email templates to newsletter subscribers
const NewsletterSender = ({ subscribers }) => {
  const [templates, setTemplates] = useState([])
  const [templateId, setTemplateId] = useState('')
  const [html, setHtml] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [phone, setPhone] = useState(false) // preview at phone width

  const template = templates.find(item => item._id === templateId)

  useEffect(() => {
    getEmailTemplates()
      .then(response => {
        const list = response.data.data
        setTemplates(list)
        setTemplateId(list[0]?._id || '')
      })
      .catch(requestError => setError(errorText(requestError)))
      .finally(() => setLoading(false))
  }, [])

  // Show how the chosen template will look
  useEffect(() => {
    if (!template) return undefined

    let current = true

    previewEmail(previewFields(template))
      .then(response => {
        if (current) setHtml(response.data.data.html)
      })
      .catch(requestError => {
        if (current) setError(errorText(requestError))
      })

    return () => {
      current = false
    }
  }, [template])

  const chooseTemplate = id => {
    if (id === templateId) return

    setTemplateId(id)
    setHtml('')
    setNotice('')
    setError('')
  }

  const run = async request => {
    setSending(true)
    setNotice('')
    setError('')

    try {
      const response = await request()
      setNotice(response.data.message)
    } catch (requestError) {
      setError(errorText(requestError))
    } finally {
      setSending(false)
    }
  }

  // emails is empty when the template goes to all subscribers
  const handleSend = emails => {
    setDialogOpen(false)
    run(() => sendEmailTemplate(template._id, emails))
  }

  return (
    <section aria-labelledby='send-newsletter-title' className='overflow-hidden border border-line bg-white'>
      <header className='flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-5 sm:px-6'>
        <div>
          <h2 id='send-newsletter-title' className='font-display text-lg font-semibold'>Send a newsletter</h2>
          <p className='text-sm text-ink-soft'>Pick a template. Each subscriber gets their own email.</p>
        </div>
        <Link to='/admin/email-templates' className='text-sm font-semibold underline underline-offset-4 hover:text-clay'>
          Create or edit templates
        </Link>
      </header>

      {loading && <Loader label='Loading templates…' className='py-10' />}

      {!loading && !error && templates.length === 0 && (
        <p className='px-6 py-10 text-center text-sm'>You have no templates yet. Create one first.</p>
      )}

      {template && (
        <div className='grid lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]'>
          <div className='flex flex-col gap-5 border-b border-line p-4 sm:p-6 lg:border-b-0 lg:border-r'>
            <div>
              <p className='mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>1. Choose a template</p>
              <ul className='-mr-3 grid max-h-[28rem] content-start gap-2 overflow-y-auto pr-3 [scrollbar-color:var(--stone)_transparent] [scrollbar-width:thin]'>
                {templates.map(item => {
                  const active = item._id === templateId

                  return (
                    <li key={item._id}>
                      <button
                        type='button'
                        aria-pressed={active}
                        onClick={() => chooseTemplate(item._id)}
                        className={`flex w-full items-center gap-3 border p-3 text-left transition-colors ${active ? 'border-clay bg-clay/5' : 'border-line hover:border-ink'}`}
                      >
                        <span className={`grid size-10 shrink-0 place-items-center ${active ? 'bg-clay text-white' : 'bg-ivory text-ink-soft'}`}>
                          <FiMail aria-hidden='true' className='size-4' />
                        </span>
                        <span className='min-w-0'>
                          <span className='block truncate text-sm font-semibold'>{item.name}</span>
                          <span className='block truncate text-xs text-ink-soft'>{item.subject}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className='grid gap-3'>
              <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>2. Send it</p>
              <button
                type='button'
                disabled={sending}
                onClick={() => setDialogOpen(true)}
                className={`${buttonClass} border-ink bg-ink text-ivory hover:bg-clay`}
              >
                <FiSend aria-hidden='true' className='size-4' />
                {sending ? 'Sending…' : 'Send email'}
              </button>
              <button
                type='button'
                disabled={sending}
                onClick={() => run(() => sendTestEmail(template._id))}
                className={`${buttonClass} border-line bg-white hover:border-ink`}
              >
                Send a test to me
              </button>
            </div>
          </div>

          <div className='min-w-0 bg-ivory p-4 sm:p-6'>
            <div className='mb-3 flex flex-wrap items-center justify-between gap-3'>
              <p className='min-w-0 truncate text-sm'>
                <span className='text-ink-soft'>Subject:</span> <span className='font-semibold'>{template.subject}</span>
              </p>
              <div className='flex'>
                {[
                  { value: false, label: 'Desktop preview', icon: FiMonitor },
                  { value: true, label: 'Phone preview', icon: FiSmartphone }
                ].map(({ value, label, icon: Icon }) => (
                  <button
                    key={label}
                    type='button'
                    aria-label={label}
                    aria-pressed={phone === value}
                    onClick={() => setPhone(value)}
                    className={`grid size-9 place-items-center border ${phone === value ? 'border-ink bg-ink text-ivory' : 'border-line bg-white'}`}
                  >
                    <Icon aria-hidden='true' className='size-4' />
                  </button>
                ))}
              </div>
            </div>
            <iframe
              title='Email preview'
              sandbox=''
              srcDoc={html}
              className={`mx-auto block h-[560px] w-full border border-line bg-white shadow-[0_18px_40px_-24px_rgba(23,22,20,0.4)] ${phone ? 'max-w-[375px]' : ''}`}
            />
          </div>
        </div>
      )}

      {notice && <p role='status' className='m-4 border border-ok/20 bg-ok/5 px-3 py-2 text-sm text-ok sm:mx-6'>{notice}</p>}
      {error && <p role='alert' className='m-4 border border-bad/20 bg-bad/5 px-3 py-2 text-sm text-bad sm:mx-6'>{error}</p>}

      {dialogOpen && (
        <SendEmailDialog
          template={template}
          subscribers={subscribers}
          onSend={handleSend}
          onClose={() => setDialogOpen(false)}
        />
      )}
    </section>
  )
}

export default NewsletterSender
