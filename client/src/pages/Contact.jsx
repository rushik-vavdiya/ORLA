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
  'min-h-12 w-full border-0 border-b border-line bg-transparent px-0 py-3 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-soft/60 focus:border-clay'

const labelClass = 'grid gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft'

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
          compact
          eyebrow='Get in touch'
          crumb='Contact'
          title={
            <>
              We’re here{' '}
              <em className='font-editorial text-[1.1em] font-normal italic tracking-[-0.03em] text-clay'>to help.</em>
            </>
          }
          intro='Whether you’re discovering ORLA or building an independent label, find a helpful starting point below.'
          image='/images/editorial/boutique-interior.jpg'
          imageAlt='A calm ORLA boutique interior with folded knitwear'
          position='center 55%'
        />

        <Container className='py-16 sm:py-24'>
          <div className='grid gap-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)] lg:gap-20'>
            <Reveal>
              <section aria-labelledby='contact-form-title'>
                <p className='mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay'>Send us a note</p>
                <h2 id='contact-form-title' className='font-display text-[clamp(30px,4vw,48px)] font-semibold leading-[1.02] tracking-[-0.045em]'>
                  How can we{' '}
                  <em className='font-editorial text-[1.08em] font-normal italic'>help?</em>
                </h2>
                <p className='mt-4 max-w-[48ch] text-sm leading-6 text-ink-soft'>
                  Send us a message and our team will review your enquiry.
                </p>

                <form onSubmit={handleSubmit} className='mt-10 grid gap-8'>
                  <div className='grid gap-8 sm:grid-cols-2'>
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
                      className={`${fieldClass} resize-y`}
                    />
                  </label>
                  {error && <p role='alert' className='border-l-2 border-bad bg-bad/10 px-4 py-3 text-sm text-bad'>{error}</p>}
                  {success && <p role='status' className='border-l-2 border-ok bg-ok/10 px-4 py-3 text-sm text-ok'>{success}</p>}
                  <button
                    type='submit'
                    disabled={submitting}
                    className='group inline-flex min-h-14 w-fit items-center gap-6 bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors hover:bg-clay disabled:cursor-wait disabled:opacity-60'
                  >
                    {submitting ? 'Sending…' : 'Send message'}
                    <span aria-hidden='true' className='transition-transform duration-300 group-hover:translate-x-1.5'>→</span>
                  </button>
                </form>
              </section>
            </Reveal>

            <aside className='space-y-6'>
              <Reveal delay={120}>
                <section className='editorial-image group relative isolate overflow-hidden bg-ink p-8 text-ivory'>
                  <img src='/images/editorial/tailoring-flatlay.jpg' alt='' loading='lazy' className='absolute inset-0 -z-20 size-full object-cover opacity-60' />
                  <div className='absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/60 to-ink/20' />
                  <p className='text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory/70'>Shopping with ORLA</p>
                  <h2 className='mt-24 font-display text-2xl font-semibold tracking-[-0.03em]'>Need a quick answer?</h2>
                  <p className='mt-2 text-sm leading-6 text-ivory/75'>
                    Browse common questions about discovering labels, shopping and your account.
                  </p>
                  <Link
                    to='/faq'
                    className='mt-6 inline-flex min-h-10 items-center border-b border-ivory text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors hover:border-clay hover:text-clay'
                  >
                    Visit the FAQs <span aria-hidden='true' className='ml-3 transition-transform group-hover:translate-x-1'>→</span>
                  </Link>
                </section>
              </Reveal>

              <Reveal delay={240}>
                <section className='group border border-line bg-white p-8 transition-all duration-500 hover:border-clay/50'>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.18em] text-clay'>Independent label?</p>
                  <h2 className='mt-3 font-display text-2xl font-semibold tracking-[-0.03em]'>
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
            </aside>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  )
}

export default Contact
