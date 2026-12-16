import { resizedImage } from '@shared/utils/image.js'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FiArrowLeft, FiArrowUp, FiTrash2, FiUpload } from 'react-icons/fi'
import {
  createEmailTemplate,
  getEmailTemplate,
  previewEmail,
  updateEmailTemplate,
  uploadEmailImage
} from '@shared/api/emailTemplates.api.js'
import { EMAIL_STARTERS } from '../utils/emailStarters.js'
import { IMAGE_ACCEPT } from '@shared/utils/reviewForm.js'

const MAX_IMAGES = 6
const MAX_FILE_SIZE = 5 * 1024 * 1024

const fieldClass =
  'w-full border border-line bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-clay focus:ring-2 focus:ring-clay/15'

const errorText = error =>
  error.response?.data?.errors?.[0]?.message || error.response?.data?.message || error.message || 'Request failed'

// Only the fields the server accepts
const toForm = template => ({
  name: template.name || '',
  subject: template.subject || '',
  heading: template.heading || '',
  message: template.message || '',
  buttonText: template.buttonText || '',
  buttonUrl: template.buttonUrl || '',
  images: (template.images || []).map(({ url, alt }) => ({ url, alt: alt || '' }))
})

const EmailTemplateEditor = () => {
  const { templateId } = useParams() // undefined for a new template
  const [params] = useSearchParams()
  const navigate = useNavigate()

  const [form, setForm] = useState(() => {
    if (templateId) return null
    const starter = EMAIL_STARTERS.find(item => item.key === params.get('start'))
    return toForm(starter?.template || {})
  })
  const [html, setHtml] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!templateId) return undefined
    let active = true

    getEmailTemplate(templateId)
      .then(response => {
        if (active) setForm(toForm(response.data.data))
      })
      .catch(requestError => {
        if (active) setError(errorText(requestError))
      })

    return () => {
      active = false
    }
  }, [templateId])

  // Redraw the preview shortly after the admin stops typing
  useEffect(() => {
    if (!form) return undefined
    const controller = new AbortController()

    const timer = setTimeout(() => {
      const { name: _name, ...content } = form
      previewEmail(content, { signal: controller.signal })
        .then(response => setHtml(response.data.data.html))
        .catch(() => {}) // the last good preview stays on screen
    }, 400)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [form])

  const change = (field, value) => {
    setForm(current => ({ ...current, [field]: value }))
    setNotice('')
  }

  const handleFiles = async event => {
    const files = [...event.target.files]
    event.target.value = '' // lets the same file be chosen again

    const room = MAX_IMAGES - form.images.length
    setError(files.length > room ? `Only ${MAX_IMAGES} images fit in one email.` : '')
    setUploading(true)

    for (const file of files.slice(0, room)) {
      if (file.size > MAX_FILE_SIZE) {
        setError(`${file.name} is larger than 5 MB.`)
        continue
      }

      try {
        const response = await uploadEmailImage(file)
        const image = { url: response.data.data.url, alt: '' }
        setForm(current => ({ ...current, images: [...current.images, image] }))
      } catch (requestError) {
        setError(errorText(requestError))
      }
    }

    setUploading(false)
  }

  const updateImages = update => {
    setForm(current => ({ ...current, images: update(current.images) }))
    setNotice('')
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      if (templateId) {
        await updateEmailTemplate(templateId, form)
        setNotice('Template saved.')
      } else {
        await createEmailTemplate(form)
        navigate('/admin/email-templates')
      }
    } catch (requestError) {
      setError(errorText(requestError))
    } finally {
      setSaving(false)
    }
  }

  const backLink = (
    <Link to='/admin/email-templates' className='inline-flex items-center gap-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink'>
      <FiArrowLeft aria-hidden='true' className='size-4' />
      All templates
    </Link>
  )

  if (!form) {
    return (
      <div className='grid gap-4'>
        {backLink}
        <p role={error ? 'alert' : 'status'} className={`border border-line bg-white p-6 text-sm ${error ? 'text-bad' : 'text-ink-soft'}`}>
          {error || 'Loading template…'}
        </p>
      </div>
    )
  }

  const textField = (field, label, props) => (
    <label className='grid gap-1.5 text-sm font-medium'>
      {label}
      <input type='text' value={form[field]} onChange={event => change(field, event.target.value)} className={fieldClass} {...props} />
    </label>
  )

  return (
    <div className='grid gap-4'>
      {backLink}

      <div className='grid items-start gap-5 xl:grid-cols-2'>
        <form onSubmit={handleSubmit} className='grid gap-4 border border-line bg-white p-5 sm:p-6'>
          <h2 className='font-display text-lg font-semibold tracking-[-0.02em]'>
            {templateId ? 'Edit template' : 'New template'}
          </h2>

          {textField('name', 'Template name (only you see this)', { required: true, minLength: 2, maxLength: 100 })}
          {textField('subject', 'Email subject', { required: true, maxLength: 150 })}
          {textField('heading', 'Heading', { maxLength: 150 })}

          <label className='grid gap-1.5 text-sm font-medium'>
            Message
            <textarea
              value={form.message}
              onChange={event => change('message', event.target.value)}
              required
              rows={7}
              maxLength={10000}
              className={`${fieldClass} resize-y leading-6`}
            />
          </label>

          <fieldset className='grid gap-3'>
            <legend className='mb-2 text-sm font-medium'>Images ({form.images.length}/{MAX_IMAGES})</legend>
            <p className='text-xs text-ink-soft'>The first image is the large one at the top. JPG, PNG, WEBP, AVIF, HEIC and more, up to 5 MB each.</p>

            {form.images.map((image, index) => (
              <div key={image.url} className='flex items-center gap-3 border border-line p-2'>
                <img loading='lazy' decoding='async' src={resizedImage(image.url, 160)} alt='' className='size-16 shrink-0 bg-stone object-cover' />
                <input
                  type='text'
                  value={image.alt}
                  onChange={event => updateImages(images => images.map((item, i) => (i === index ? { ...item, alt: event.target.value } : item)))}
                  maxLength={150}
                  aria-label={`Description of image ${index + 1}`}
                  placeholder='Describe the picture'
                  className={`${fieldClass} min-w-0`}
                />
                <button
                  type='button'
                  disabled={index === 0}
                  onClick={() => updateImages(images => [images[index], ...images.filter((_, i) => i !== index)])}
                  aria-label={`Make image ${index + 1} the top image`}
                  title='Make this the top image'
                  className='grid size-9 shrink-0 place-items-center border border-line hover:border-ink disabled:opacity-30'
                >
                  <FiArrowUp aria-hidden='true' className='size-4' />
                </button>
                <button
                  type='button'
                  onClick={() => updateImages(images => images.filter((_, i) => i !== index))}
                  aria-label={`Remove image ${index + 1}`}
                  title='Remove'
                  className='grid size-9 shrink-0 place-items-center border border-line text-bad hover:border-bad'
                >
                  <FiTrash2 aria-hidden='true' className='size-4' />
                </button>
              </div>
            ))}

            {form.images.length < MAX_IMAGES && (
              <label className='flex cursor-pointer items-center justify-center gap-2 border border-dashed border-ink/30 bg-ivory px-4 py-5 text-sm font-medium hover:border-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-clay'>
                <FiUpload aria-hidden='true' className='size-4' />
                {uploading ? 'Uploading…' : 'Add images'}
                <input type='file' accept={IMAGE_ACCEPT} multiple disabled={uploading} onChange={handleFiles} className='sr-only' />
              </label>
            )}
          </fieldset>

          <div className='grid gap-4 sm:grid-cols-2'>
            {textField('buttonText', 'Button text', { maxLength: 40 })}
            {textField('buttonUrl', 'Button link', { type: 'url', maxLength: 500, placeholder: 'https://' })}
          </div>

          {error && <p role='alert' className='border border-bad/20 bg-bad/5 px-3 py-2 text-sm text-bad'>{error}</p>}
          {notice && <p role='status' className='border border-ok/20 bg-ok/5 px-3 py-2 text-sm text-ok'>{notice}</p>}

          <button
            type='submit'
            disabled={saving || uploading}
            className='min-h-11 justify-self-start bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
          >
            {saving ? 'Saving…' : 'Save template'}
          </button>
        </form>

        <section className='border border-line bg-white xl:sticky xl:top-20'>
          <div className='border-b border-line px-5 py-3'>
            <h3 className='font-display text-base font-semibold'>Preview</h3>
            <p className='truncate text-sm text-ink-soft'>Subject: {form.subject || '—'}</p>
          </div>
          {/* sandbox: the email is only shown, nothing in it can run */}
          <iframe title='Email preview' sandbox='' srcDoc={html} className='h-[70vh] min-h-[480px] w-full' />
        </section>
      </div>
    </div>
  )
}

export default EmailTemplateEditor
