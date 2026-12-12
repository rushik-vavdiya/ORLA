import { useState } from 'react'
import { Link } from 'react-router-dom'
import AnnouncementBar from '../components/home/AnnouncementBar.jsx'
import Footer from '../components/home/Footer.jsx'
import Navbar from '../components/home/Navbar.jsx'
import Container from '../components/ui/Container.jsx'
import PageHero from '../components/ui/PageHero.jsx'
import Reveal from '../components/ui/Reveal.jsx'
import { submitContactMessage } from '../features/contact/redux/contact.api.js'

const fieldClass =
  'mt-2 min-h-12 w-full rounded-sm border border-line bg-ivory px-4 py-3 text-[14px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-soft/55 focus:border-clay focus:ring-2 focus:ring-clay/15'

const labelClass =
  'grid gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'

const emptyForm = { name: '', email: '', about: '', message: '' }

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
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main'>
        <PageHero
          eyebrow='Get in touch'
          crumb='Contact'
          title={
            <>
              We’re here{' '}
              <em className='font-editorial text-[1.1em] font-normal italic tracking-[-0.03em] text-clay'>to help.</em>
            </>
          }
          intro='Whether you’re discovering ORLA or building an independent label, find a helpful starting point below.'
        />

        <Container className='py-14 sm:py-20'>
          <div className='grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)] lg:gap-10'>
            <Reveal className='h-full'>
              <section
                aria-labelledby='contact-form-title'
                className='relative h-full overflow-hidden border border-line bg-white p-6 shadow-[0_24px_70px_-52px_rgba(23,22,20,0.45)] sm:p-10 lg:p-12'
              >
                <span aria-hidden='true' className='absolute left-0 top-0 h-1 w-20 bg-clay' />
                <div className='mb-8 flex items-start justify-between gap-4 border-b border-line pb-6 sm:mb-10'>
                  <div>
                    <p className='mb-3 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-clay'>
                      <span className='h-px w-7 bg-clay' />
                      Send us a note
                    </p>
                    <h2
                      id='contact-form-title'
                      className='font-display text-[clamp(30px,4vw,48px)] font-semibold leading-[1.02] tracking-[-0.045em]'
                    >
                      Let’s start a{' '}
                      <em className='font-editorial text-[1.08em] font-normal italic text-clay'>
                        conversation.
                      </em>
                    </h2>
                    <p className='mt-4 max-w-[48ch] text-sm leading-6 text-ink-soft'>
                      Tell us what you need a hand with and our team will review your enquiry.
                    </p>
                  </div>
                  <span className='hidden font-editorial text-5xl italic leading-none text-clay/60 sm:block'>
                    01
                  </span>
                </div>

                <form onSubmit={handleSubmit} className='grid gap-6 sm:gap-7'>
                  <div className='grid gap-5 sm:grid-cols-2 sm:gap-6'>
                    <label className={labelClass}>
                      Your name
                      <input
                        type='text'
                        name='name'
                        value={form.name}
                        onChange={handleChange}
                        placeholder='Name'
                        autoComplete='name'
                        minLength={2}
                        maxLength={100}
                        required
                        className={fieldClass}
                      />
                    </label>
                    <label className={labelClass}>
                      Email address
                      <input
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
                    </label>
                  </div>
                  <label className={labelClass}>
                    What is this about?
                    <select
                      name='about'
                      value={form.about}
                      onChange={handleChange}
                      className={fieldClass}
                      required
                    >
                      <option value='' disabled>Select a topic</option>
                      <option value='An order'>An order</option>
                      <option value='Shopping on ORLA'>Shopping on ORLA</option>
                      <option value='Selling on ORLA'>Selling on ORLA</option>
                      <option value='Something else'>Something else</option>
                    </select>
                  </label>
                  <label className={labelClass}>
                    Your message
                    <textarea
                      name='message'
                      value={form.message}
                      onChange={handleChange}
                      rows='5'
                      placeholder='Tell us a little more…'
                      minLength={5}
                      maxLength={5000}
                      required
                      className={`${fieldClass} min-h-40 resize-y`}
                    />
                  </label>
                  {error && (
                    <p role='alert' className='border-l-2 border-bad bg-bad/10 px-4 py-3 text-sm text-bad'>
                      {error}
                    </p>
                  )}
                  {success && (
                    <p role='status' className='border-l-2 border-ok bg-ok/10 px-4 py-3 text-sm text-ok'>
                      {success}
                    </p>
                  )}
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

            <aside aria-label='Contact resources' className='grid gap-4 sm:grid-cols-2 lg:grid-cols-1'>
              <Reveal delay={120}>
                <section className='editorial-image group relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden bg-ink p-7 text-ivory sm:col-span-2 sm:min-h-[320px] lg:col-span-1'>
                  <img src='/images/editorial/tailoring-flatlay.webp' alt='' loading='lazy' className='absolute inset-0 -z-20 size-full object-cover opacity-60' />
                  <div className='absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/65 to-ink/10' />
                  <p className='mb-4 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory/75'>
                    <span className='font-editorial text-xl italic text-clay'>01</span>
                    Shopping with ORLA
                  </p>
                  <h2 className='max-w-[16ch] font-display text-3xl font-semibold leading-tight tracking-[-0.04em]'>
                    Need a quick <em className='font-editorial font-normal italic text-clay'>answer?</em>
                  </h2>
                  <p className='mt-3 max-w-[40ch] text-sm leading-6 text-ivory/75'>
                    Browse common questions about discovering labels, shopping and your account.
                  </p>
                  <Link
                    to='/faq'
                    className='mt-6 inline-flex min-h-10 w-fit items-center border-b border-ivory text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors hover:border-clay hover:text-clay'
                  >
                    Visit the FAQs <span aria-hidden='true' className='ml-3 transition-transform group-hover:translate-x-1'>→</span>
                  </Link>
                </section>
              </Reveal>

              <Reveal delay={240}>
                <section className='group h-full border border-line bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-clay/50 hover:shadow-[0_20px_40px_-32px_rgba(23,22,20,0.4)] sm:p-7'>
                  <p className='flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-clay'>
                    Independent label?
                    <span className='font-editorial text-xl italic text-clay/60'>02</span>
                  </p>
                  <h2 className='mt-8 font-display text-2xl font-semibold tracking-[-0.03em]'>
                    Join the <em className='font-editorial text-[1.1em] font-normal italic'>ORLA edit</em>
                  </h2>
                  <p className='mt-2 text-sm leading-6 text-ink-soft'>
                    Share your label with our team and apply to sell on ORLA.
                  </p>
                  <Link
                    to='/become-a-seller'
                    className='mt-6 inline-flex min-h-10 items-center border-b border-ink text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors hover:border-clay hover:text-clay'
                  >
                    Sell on ORLA <span aria-hidden='true' className='ml-3 transition-transform group-hover:translate-x-1'>→</span>
                  </Link>
                </section>
              </Reveal>

              <Reveal delay={320}>
                <section className='border border-line bg-stone/60 p-6 sm:p-7'>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft'>
                    Customer care hours
                  </p>
                  <div className='mt-5 grid gap-3 text-[13px] sm:grid-cols-2 lg:grid-cols-1'>
                    <p className='flex items-center justify-between gap-4 border-b border-line/70 pb-3'>
                      <span className='text-ink-soft'>Monday – Friday</span>
                      <span className='font-medium tabular-nums'>09:00 – 18:00</span>
                    </p>
                    <p className='flex items-center justify-between gap-4 border-b border-line/70 pb-3 lg:border-0 lg:pb-0'>
                      <span className='text-ink-soft'>Saturday</span>
                      <span className='font-medium tabular-nums'>10:00 – 16:00</span>
                    </p>
                  </div>
                </section>
              </Reveal>
            </aside>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  )
}

export default Contact
