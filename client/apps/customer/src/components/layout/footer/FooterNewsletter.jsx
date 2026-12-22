import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { createNewsletterSignup } from '@shared/api/newsletter.api.js'
import { Button, Input } from '@shared/components/ui'

// Email signup. Uses the existing newsletter API.
const FooterNewsletter = () => {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState({ type: '', text: '' })
  const [submitting, setSubmitting] = useState(false)

  const submit = async event => {
    event.preventDefault()
    const value = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return setStatus({ type: 'error', text: 'Please enter a valid email address.' })

    setSubmitting(true)
    setStatus({ type: '', text: '' })
    try {
      await createNewsletterSignup(value)
      setEmail('')
      setStatus({ type: 'success', text: 'Thank you for subscribing.' })
    } catch (error) {
      setStatus({ type: 'error', text: error.response?.data?.message || error.message || 'Unable to subscribe right now. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form noValidate onSubmit={submit} className='w-full max-w-md'>
      <div className='flex items-start gap-2'>
        <Input
          name='email' type='email' autoComplete='email' placeholder='Your email address' aria-label='Email address'
          wrapperClassName='min-w-0 flex-1' maxLength={254} value={email}
          error={status.type === 'error' ? status.text : undefined}
          onChange={e => { setEmail(e.target.value); setStatus({ type: '', text: '' }) }}
        />
        <Button type='submit' loading={submitting} aria-label='Subscribe to the newsletter' className='shrink-0' rightIcon={<ArrowRight className='size-4' />}>Join</Button>
      </div>
      {status.type === 'success' && <p role='status' className='mt-2 text-sm text-success-500'>{status.text}</p>}
    </form>
  )
}

export default FooterNewsletter
