import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiClock, FiHelpCircle, FiPackage, FiShoppingBag } from 'react-icons/fi'
import InfoPage, { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'
import Reveal from '../../components/common/Reveal.jsx'
import { submitContactMessage } from '@shared/api/contact.api.js'
import { siteImages } from '@shared/assets/cloudImages.js'

const tailoringFlatlayImage = siteImages['tailoring-flatlay']

const fieldClass =
  'mt-2 min-h-12 w-full border border-line bg-ivory px-4 py-3 text-[14px] normal-case tracking-normal text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-soft/55 focus:border-clay focus:ring-2 focus:ring-clay/15'

const labelClass = 'grid gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'

const emptyForm = { name: '', email: '', whatsappNumber: '', about: '', message: '' }

const topics = [
  { icon: FiPackage, title: 'An order', text: 'Questions about delivery, returns or an item you have ordered.', to: '/shipping', cta: 'Shipping info' },
  { icon: FiHelpCircle, title: 'Quick answers', text: 'Common questions about shopping and your account.', to: '/faq', cta: 'Visit the FAQs' },
  { icon: FiShoppingBag, title: 'Selling on ORLA', text: 'Apply to bring your independent label to ORLA.', to: '/sell-on-orla', cta: 'Sell on ORLA' }
]

const helpLinks = [
  { label: 'Shipping', to: '/shipping' },
  { label: 'Returns', to: '/returns' },
  { label: 'Size guide', to: '/size-guide' },
  { label: 'FAQs', to: '/faq' }
]

const Contact = () => {
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const handleChange = event => {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value }))
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setSubmitting(true)
    setSuccess('')
    setError('')

    try {
      await submitContactMessage(form)
      setForm(emptyForm)
      setSuccess('Thank you — your message has been received.')
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Unable to send your message. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <InfoPage
      eyebrow='Get in touch'
      crumb='Contact'
      title={<>We’re here <Accent>to help.</Accent></>}
      intro='Whether you are shopping with us or building an independent label, our team is ready to help.'
    >
      <section className='border-b border-line bg-white'>
        <Container className='py-12 sm:py-16'>
          <ul className='grid gap-4 md:grid-cols-3'>
            {topics.map((topic, index) => (
              <Reveal as='li' key={topic.title} delay={index * 100}>
                <Link to={topic.to} className='group flex h-full flex-col border border-line bg-ivory p-7 transition-all duration-300 hover:-translate-y-1 hover:border-clay/50 hover:shadow-[0_20px_40px_-32px_rgba(23,22,20,0.4)]'>
                  <topic.icon aria-hidden='true' className='size-6 text-clay' />
                  <h2 className='mt-6 font-display text-2xl font-semibold tracking-[-0.03em]'>{topic.title}</h2>
                  <p className='mt-2 flex-1 text-sm leading-6 text-ink-soft'>{topic.text}</p>
                  <span className='mt-6 text-[11px] font-semibold uppercase tracking-[0.14em]'>
                    {topic.cta} <span aria-hidden='true' className='ml-2 inline-block transition-transform group-hover:translate-x-1'>→</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>

      <Container className='py-14 sm:py-24'>
        <div className='grid items-start gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)] lg:gap-14'>
          <Reveal>
            <section aria-labelledby='contact-form-title' className='relative border border-line bg-white p-6 sm:p-10 lg:p-12'>
              <span aria-hidden='true' className='absolute left-0 top-0 h-1 w-20 bg-clay' />
              <Eyebrow>Send us a note</Eyebrow>
              <h2 id='contact-form-title' className='font-display text-[clamp(28px,3.6vw,44px)] font-semibold leading-[1.02] tracking-[-0.045em]'>
                Let’s start a <Accent>conversation.</Accent>
              </h2>
              <p className='mt-3 max-w-[48ch] text-sm leading-6 text-ink-soft'>
                Share a few details, including your order number if you have one, and our team will review your enquiry.
              </p>

              <form onSubmit={handleSubmit} className='mt-8 grid gap-6'>
                <div className='grid gap-6 sm:grid-cols-2'>
                  <label className={labelClass}>
                    Your name
                    <input type='text' name='name' value={form.name} onChange={handleChange} placeholder='Name' autoComplete='name' minLength={2} maxLength={100} required className={fieldClass} />
                  </label>
                  <label className={labelClass}>
                    Email address
                    <input type='email' name='email' value={form.email} onChange={handleChange} placeholder='you@example.com' autoComplete='email' maxLength={254} required className={fieldClass} />
                  </label>
                </div>
                <label className={labelClass}>
                  WhatsApp number (optional)
                  <input type='tel' name='whatsappNumber' value={form.whatsappNumber} onChange={handleChange} placeholder='+1 555 123 4567' autoComplete='tel' inputMode='tel' maxLength={25} className={fieldClass} />
                </label>
                <label className={labelClass}>
                  What is this about?
                  <select name='about' value={form.about} onChange={handleChange} className={fieldClass} required>
                    <option value='' disabled>Select a topic</option>
                    <option value='An order'>An order</option>
                    <option value='Shopping on ORLA'>Shopping on ORLA</option>
                    <option value='Selling on ORLA'>Selling on ORLA</option>
                    <option value='Something else'>Something else</option>
                  </select>
                </label>
                <label className={labelClass}>
                  Your message
                  <textarea name='message' value={form.message} onChange={handleChange} rows='5' placeholder='Tell us a little more…' minLength={5} maxLength={5000} required className={`${fieldClass} min-h-40 resize-y`} />
                </label>
                {error && <p role='alert' className='border-l-2 border-bad bg-bad/10 px-4 py-3 text-sm text-bad'>{error}</p>}
                {success && <p role='status' className='border-l-2 border-ok bg-ok/10 px-4 py-3 text-sm text-ok'>{success}</p>}
                <button
                  type='submit'
                  disabled={submitting}
                  className='group inline-flex min-h-14 w-full items-center justify-between gap-6 bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60 sm:w-fit sm:justify-start sm:px-8'
                >
                  {submitting ? 'Sending…' : 'Send message'}
                  <span aria-hidden='true' className='transition-transform duration-300 group-hover:translate-x-1.5'>→</span>
                </button>
              </form>
            </section>
          </Reveal>

          <aside aria-label='Customer care' className='flex flex-col gap-4 lg:self-stretch'>
            <Reveal delay={120}>
              <section className='editorial-image relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden bg-ink p-7 text-ivory'>
                <img src={tailoringFlatlayImage} alt='' loading='lazy' className='absolute inset-0 -z-20 size-full object-cover opacity-60' />
                <div className='absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/65 to-ink/10' />
                <h2 className='max-w-[16ch] font-display text-3xl font-semibold leading-tight tracking-[-0.04em]'>
                  Care that feels <Accent>personal.</Accent>
                </h2>
                <p className='mt-3 max-w-[38ch] text-sm leading-6 text-ivory/75'>Having your order number ready helps us look into your question faster.</p>
              </section>
            </Reveal>
            <Reveal delay={220}>
              <section className='border border-line bg-stone/60 p-6 sm:p-7'>
                <p className='flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft'>
                  <FiClock aria-hidden='true' className='size-4 text-clay' /> Customer care hours
                </p>
                <dl className='mt-5 grid gap-3 text-[13px]'>
                  <div className='flex items-center justify-between gap-4 border-b border-line/70 pb-3'>
                    <dt className='text-ink-soft'>Monday – Friday</dt><dd className='font-medium tabular-nums'>09:00 – 18:00</dd>
                  </div>
                  <div className='flex items-center justify-between gap-4'>
                    <dt className='text-ink-soft'>Saturday</dt><dd className='font-medium tabular-nums'>10:00 – 16:00</dd>
                  </div>
                </dl>
              </section>
            </Reveal>
            <Reveal delay={320} className='flex-1'>
              <section aria-labelledby='contact-help-title' className='flex h-full flex-col justify-between gap-5 bg-ink p-6 text-ivory sm:p-7'>
                <h2 id='contact-help-title' className='font-display text-2xl font-semibold tracking-[-0.03em]'>
                  Before you <Accent>write.</Accent>
                </h2>
                <ul className='grid grid-cols-2 gap-x-6 border-t border-ivory/15'>
                  {helpLinks.map(link => (
                    <li key={link.to} className='border-b border-ivory/15'>
                      <Link to={link.to} className='group flex min-h-11 items-center justify-between gap-4 py-2 text-[13px] text-ivory/80 transition-colors hover:text-ivory'>
                        {link.label}
                        <span aria-hidden='true' className='text-clay transition-transform group-hover:translate-x-1'>→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          </aside>
        </div>
      </Container>
    </InfoPage>
  )
}

export default Contact
