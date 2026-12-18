import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FiArrowRight,
  FiArrowUpRight,
  FiCheck,
  FiClock,
  FiHelpCircle,
  FiMessageCircle,
  FiPackage,
  FiRefreshCw,
  FiSend,
  FiShoppingBag,
  FiTag,
  FiTruck
} from 'react-icons/fi'
import { TbRuler2 } from 'react-icons/tb'
import InfoPage, { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'
import { submitContactMessage } from '@shared/api/contact.api.js'

const emptyForm = {
  name: '',
  email: '',
  whatsappNumber: '',
  about: '',
  message: ''
}

const MESSAGE_MAX = 5000

// The values must match the server's list of topics
const topics = [
  {
    value: 'An order',
    icon: FiPackage,
    text: 'Tracking, delivery, returns or a problem',
    placeholder: 'Include your order number (it starts with MH-) and tell us what happened…'
  },
  {
    value: 'Shopping on ORLA',
    icon: FiShoppingBag,
    text: 'Products, sizes, payments or your account',
    placeholder: 'Which product or page is this about? Tell us a little more…'
  },
  {
    value: 'Selling on ORLA',
    icon: FiTag,
    text: 'Opening a shop or a question as a seller',
    placeholder: 'Tell us about your label, or the question you have as a seller…'
  },
  {
    value: 'Something else',
    icon: FiMessageCircle,
    text: 'Feedback, partnerships or anything else',
    placeholder: 'Tell us a little more…'
  }
]

const quickAnswers = [
  { label: 'Shipping', text: 'Delivery times and fees', to: '/shipping', icon: FiTruck },
  { label: 'Returns', text: 'How to send something back', to: '/returns', icon: FiRefreshCw },
  { label: 'Size guide', text: 'Find the right fit', to: '/size-guide', icon: TbRuler2 },
  { label: 'FAQs', text: 'Answers to common questions', to: '/faq', icon: FiHelpCircle }
]

const careHours = [
  { days: 'Monday – Friday', hours: '09:00 – 18:00' },
  { days: 'Saturday', hours: '10:00 – 16:00' }
]

const fieldClass =
  'box-border h-12 w-full rounded-lg border border-line bg-white px-3.5 text-sm outline-none transition placeholder:text-ink-soft/60 hover:border-ink/30 focus:border-clay focus:ring-2 focus:ring-clay/15'

const Label = ({ htmlFor, children, optional = false }) => (
  <label htmlFor={htmlFor} className='mb-2 flex items-baseline justify-between gap-3 text-[13px] font-medium'>
    {children}
    {optional && <span className='text-xs font-normal text-ink-soft'>Optional</span>}
  </label>
)

// A numbered part of the form
const FormStep = ({ number, title, children }) => (
  <fieldset className='min-w-0'>
    <legend className='mb-4 flex items-center gap-3'>
      <span className='grid size-6 place-items-center rounded-full border border-ink/20 text-[11px] font-semibold tabular-nums text-ink-soft'>
        {number}
      </span>
      <span className='text-[12px] font-semibold uppercase tracking-[0.16em]'>{title}</span>
    </legend>
    {children}
  </fieldset>
)

// Shown in place of the form once the message is sent
const SentPanel = ({ email, onAnother }) => (
  <div role='status' className='px-6 py-14 text-center sm:px-10 sm:py-20'>
    <span className='mx-auto grid size-16 place-items-center rounded-full bg-ok/10 text-ok'>
      <FiCheck aria-hidden='true' className='size-7' strokeWidth={2.5} />
    </span>
    <h3 className='mt-6 font-display text-3xl font-semibold tracking-[-0.03em]'>Message sent.</h3>
    <p className='mx-auto mt-3 max-w-[40ch] text-sm leading-relaxed text-ink-soft'>
      Thank you for writing to us. We will reply to <strong className='font-semibold text-ink'>{email}</strong>{' '}
      within one working day.
    </p>
    <div className='mt-8 flex flex-wrap justify-center gap-3'>
      <button
        type='button'
        onClick={onAnother}
        className='inline-flex min-h-11 items-center rounded-full border border-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
      >
        Send another message
      </button>
      <Link
        to='/'
        className='inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
      >
        Continue shopping
        <FiArrowRight aria-hidden='true' className='size-4' />
      </Link>
    </div>
  </div>
)

const Contact = () => {
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [sentTo, setSentTo] = useState('')
  const [error, setError] = useState('')

  const topic = topics.find(item => item.value === form.about)

  const handleChange = event => {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value }))
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      await submitContactMessage(form)
      setSentTo(form.email)
      setForm(emptyForm)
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
      title={
        <>
          We’re here <Accent>to help.</Accent>
        </>
      }
      intro='Whether you are shopping with us or building an independent label, our team is ready to help.'
    >
      {/* Quick answers: most questions are answered on these pages */}
      <section aria-labelledby='quick-heading' className='border-b border-line bg-white'>
        <Container className='py-10 sm:py-12'>
          <div className='flex flex-wrap items-end justify-between gap-3'>
            <div>
              <Eyebrow>Quick answers</Eyebrow>
              <h2 id='quick-heading' className='font-display text-2xl font-semibold tracking-[-0.03em] sm:text-[28px]'>
                Your answer might already be here.
              </h2>
            </div>
          </div>
          <ul className='mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
            {quickAnswers.map(({ label, text, to, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className='group flex h-full items-center gap-4 rounded-xl border border-line bg-ivory/50 p-4 transition-colors hover:border-clay/50 hover:bg-clay/[0.04]'
                >
                  <span className='grid size-11 shrink-0 place-items-center rounded-full bg-white text-clay shadow-[0_1px_2px_rgba(var(--ink-rgb),0.06)]'>
                    <Icon aria-hidden='true' className='size-5' />
                  </span>
                  <span className='min-w-0 flex-1'>
                    <span className='block text-sm font-semibold'>{label}</span>
                    <span className='block text-xs leading-5 text-ink-soft'>{text}</span>
                  </span>
                  <FiArrowUpRight
                    aria-hidden='true'
                    className='size-4 shrink-0 text-ink-soft transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-clay'
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Message */}
      <section aria-labelledby='message-heading' className='bg-ivory'>
        <Container className='py-12 sm:py-16 lg:py-20'>
          <div className='grid items-start gap-10 lg:grid-cols-12 lg:gap-12 xl:gap-16'>
            {/* Left: what to expect */}
            <aside className='min-w-0 lg:sticky lg:top-28 lg:col-span-4'>
              <Eyebrow>Contact</Eyebrow>
              <h2
                id='message-heading'
                className='font-display text-[clamp(30px,3.8vw,44px)] font-semibold leading-[1.05] tracking-[-0.045em]'
              >
                Send us a <Accent>message.</Accent>
              </h2>
              <p className='mt-4 max-w-[38ch] text-sm leading-7 text-ink-soft sm:text-[15px]'>
                Tell us what you need. If it is about an order, add the order number so we can help faster.
              </p>

              <div className='mt-8 overflow-hidden rounded-2xl border border-line bg-white'>
                <div className='flex items-center gap-3.5 p-5'>
                  <span className='grid size-10 shrink-0 place-items-center rounded-full bg-clay/10 text-clay'>
                    <FiSend aria-hidden='true' className='size-4' />
                  </span>
                  <div>
                    <p className='text-sm font-semibold'>Reply within one working day</p>
                    <p className='text-xs text-ink-soft'>By email, or on WhatsApp if you add your number</p>
                  </div>
                </div>

                <div className='border-t border-line p-5'>
                  <p className='flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
                    <FiClock aria-hidden='true' className='size-3.5 text-clay' />
                    Care hours
                  </p>
                  <dl className='mt-3 space-y-2 text-sm'>
                    {careHours.map(row => (
                      <div key={row.days} className='flex justify-between gap-4'>
                        <dt className='text-ink-soft'>{row.days}</dt>
                        <dd className='font-medium tabular-nums'>{row.hours}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <Link
                to='/sell-on-orla'
                className='group mt-4 flex items-center gap-4 rounded-2xl bg-ink p-5 text-ivory transition-colors hover:bg-ink/90'
              >
                <span className='min-w-0 flex-1'>
                  <span className='block text-sm font-semibold'>Have a label of your own?</span>
                  <span className='block text-xs text-ivory/70'>See how selling on ORLA works</span>
                </span>
                <span className='grid size-9 shrink-0 place-items-center rounded-full bg-clay transition-transform group-hover:translate-x-0.5'>
                  <FiArrowRight aria-hidden='true' className='size-4' />
                </span>
              </Link>
            </aside>

            {/* Right: form */}
            <div className='min-w-0 lg:col-span-8'>
              <div className='overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-44px_rgba(var(--ink-rgb),0.35)]'>
                {sentTo ? (
                  <SentPanel email={sentTo} onAnother={() => setSentTo('')} />
                ) : (
                  <form onSubmit={handleSubmit} className='divide-y divide-line'>
                    <div className='p-5 sm:p-8'>
                      <FormStep number='1' title='What is this about?'>
                        <div className='grid gap-3 sm:grid-cols-2'>
                          {topics.map(({ value, icon: Icon, text }) => {
                            const selected = form.about === value
                            return (
                              <label
                                key={value}
                                className={`relative flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-clay ${
                                  selected ? 'border-clay bg-clay/[0.05]' : 'border-line hover:border-ink/30'
                                }`}
                              >
                                <input
                                  type='radio'
                                  name='about'
                                  value={value}
                                  checked={selected}
                                  onChange={handleChange}
                                  required
                                  className='sr-only'
                                />
                                <span
                                  className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors ${
                                    selected ? 'bg-clay text-ivory' : 'bg-ivory text-clay'
                                  }`}
                                >
                                  <Icon aria-hidden='true' className='size-[18px]' />
                                </span>
                                <span className='min-w-0 flex-1 pr-5'>
                                  <span className='block text-sm font-semibold'>{value}</span>
                                  <span className='block text-xs leading-5 text-ink-soft'>{text}</span>
                                </span>
                                {selected && (
                                  <FiCheck aria-hidden='true' className='absolute right-4 top-4 size-4 text-clay' strokeWidth={3} />
                                )}
                              </label>
                            )
                          })}
                        </div>
                      </FormStep>
                    </div>

                    <div className='p-5 sm:p-8'>
                      <FormStep number='2' title='Your details'>
                        <div className='grid gap-5 sm:grid-cols-2'>
                          <div className='min-w-0'>
                            <Label htmlFor='contact-name'>Your name</Label>
                            <input
                              id='contact-name'
                              type='text'
                              name='name'
                              value={form.name}
                              onChange={handleChange}
                              placeholder='Full name'
                              autoComplete='name'
                              minLength={2}
                              maxLength={100}
                              required
                              className={fieldClass}
                            />
                          </div>
                          <div className='min-w-0'>
                            <Label htmlFor='contact-email'>Email address</Label>
                            <input
                              id='contact-email'
                              type='email'
                              name='email'
                              value={form.email}
                              onChange={handleChange}
                              placeholder='you@example.com'
                              autoComplete='email'
                              maxLength={254}
                              required
                              className={fieldClass}
                            />
                          </div>
                          <div className='min-w-0'>
                            <Label htmlFor='contact-whatsapp' optional>WhatsApp number</Label>
                            <input
                              id='contact-whatsapp'
                              type='tel'
                              name='whatsappNumber'
                              value={form.whatsappNumber}
                              onChange={handleChange}
                              placeholder='+91 98765 43210'
                              autoComplete='tel'
                              inputMode='tel'
                              maxLength={25}
                              aria-describedby='contact-whatsapp-hint'
                              className={fieldClass}
                            />
                            <p id='contact-whatsapp-hint' className='mt-1.5 text-xs text-ink-soft'>
                              Add it if you would like a quicker reply on WhatsApp.
                            </p>
                          </div>
                        </div>
                      </FormStep>
                    </div>

                    <div className='p-5 sm:p-8'>
                      <FormStep number='3' title='Your message'>
                        <label htmlFor='contact-message' className='sr-only'>Your message</label>
                        <textarea
                          id='contact-message'
                          name='message'
                          value={form.message}
                          onChange={handleChange}
                          rows={7}
                          placeholder={topic?.placeholder || 'Tell us a little more…'}
                          minLength={5}
                          maxLength={MESSAGE_MAX}
                          required
                          aria-describedby='contact-message-count'
                          className={`${fieldClass} h-auto min-h-[160px] resize-y py-3 leading-relaxed`}
                        />
                        <div className='mt-1.5 flex justify-between gap-4 text-xs text-ink-soft'>
                          <span>
                            {form.about === 'An order' && (
                              <>
                                Find your order number under{' '}
                                <Link to='/profile/orders' className='font-medium text-clay hover:underline'>My orders</Link>.
                              </>
                            )}
                          </span>
                          <span id='contact-message-count' className='shrink-0 tabular-nums'>
                            {form.message.length.toLocaleString()} / {MESSAGE_MAX.toLocaleString()}
                          </span>
                        </div>
                      </FormStep>

                      {error && (
                        <p role='alert' className='mt-5 rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
                          {error}
                        </p>
                      )}
                    </div>

                    <div className='flex flex-col gap-4 bg-ivory/50 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8'>
                      <p className='flex items-center gap-2 text-xs text-ink-soft'>
                        <FiClock aria-hidden='true' className='size-3.5 shrink-0 text-clay' />
                        We usually reply within one working day.
                      </p>
                      <button
                        type='submit'
                        disabled={submitting}
                        className='inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60'
                      >
                        {submitting ? 'Sending…' : 'Send message'}
                        {!submitting && <FiSend aria-hidden='true' className='size-4' />}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </Container>
      </section>
    </InfoPage>
  )
}

export default Contact
