import { useEffect, useId, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import {
  FiArrowRight,
  FiBox,
  FiCheck,
  FiChevronDown,
  FiPrinter,
  FiShoppingBag,
  FiShoppingCart,
  FiStar,
  FiTag
} from 'react-icons/fi'
import { BadgeDollarSign, Camera, MapPin, Shirt, Store, Truck } from 'lucide-react'
import AnnouncementBar from '../../components/layout/AnnouncementBar.jsx'
import Navbar from '../../components/layout/Navbar.jsx'
import Footer from '../../components/layout/Footer.jsx'
import Container from '../../components/common/Container.jsx'
import Button from '../../components/common/Button.jsx'
import PartnerApplyGate from '../../components/info/PartnerApplyGate.jsx'
import SellerApplication from '../../components/account/SellerApplication.jsx'
import { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'
import { siteImages } from '@shared/assets/cloudImages.js'

const quickPoints = [
  { icon: Store, text: 'Your own store page and link' },
  { icon: BadgeDollarSign, text: 'You set the prices and keep your brand' },
  { icon: Truck, text: 'Delivery partners collect your parcels' }
]

const benefits = [
  { icon: FiShoppingBag, title: 'Your own storefront', text: 'A store page with your name, story, products, reviews and followers.' },
  { icon: FiTag, title: 'Your name, your prices', text: 'Every label keeps its identity. You decide what to sell and what to charge.' },
  { icon: FiShoppingCart, title: 'Shoppers already here', text: 'Your pieces sit next to other independent labels, with one shared checkout.' },
  { icon: FiBox, title: 'Colours, sizes and stock', text: 'Add options for every product. Stock is tracked per option, so you never oversell.' },
  { icon: FiPrinter, title: 'Live orders and labels', text: 'New orders appear as they happen. Print a shipping label when a parcel is ready.' },
  { icon: FiStar, title: 'Followers and reviews', text: 'Shoppers can follow and review your store, which builds trust for the next buyer.' }
]

const steps = [
  { title: 'Apply', text: 'Tell us about your label, your store and where you are based.' },
  { title: 'Get reviewed', text: 'Our team reviews every application before a store opens.' },
  { title: 'Approved by ORLA', text: 'Once approved, your seller dashboard opens and you can start building your store.', highlight: true },
  { title: 'Add products', text: 'Add products with photos, prices, colours, sizes and stock.' },
  { title: 'Pack and ship', text: 'Confirm orders, print labels and hand parcels to a delivery partner.' }
]

const needs = [
  { icon: Shirt, text: 'A fashion label, brand or boutique with pieces to sell' },
  { icon: Store, text: 'A store name and a short description of what makes it yours' },
  { icon: MapPin, text: 'A store address in the city you ship from' },
  { icon: Camera, text: 'Clear photos and honest details for every product' }
]

const faqs = [
  { question: 'Who can sell on ORLA?', answer: 'Independent labels, brands and boutiques. Create an account, then complete the seller application with your store details.' },
  { question: 'How long does the review take?', answer: 'Our team reviews every application. Once approved, your account opens the seller dashboard. If it is not approved, you can see the reason and apply again.' },
  { question: 'Why does my store address matter?', answer: 'Delivery partners are matched by your store’s city, state and country, so it has to be where you really ship from.' },
  { question: 'How do orders reach the customer?', answer: 'You print the label and a delivery partner in your city collects the parcel. You and the customer see every status change live.' },
  { question: 'Can I change products and prices later?', answer: 'Yes. Edit products, prices, photos and stock from your seller dashboard whenever you like.' }
]

const heading = 'font-display text-[clamp(30px,4vw,48px)] font-semibold leading-[1.04] tracking-[-0.045em]'

// Sellers already have a store, so they get a link to it instead
const ApplyButton = ({ type = 'light' }) => {
  const user = useSelector(state => state.auth.user)

  if (user?.role === 'seller') {
    return (
      <a
        href='/seller'
        className='inline-flex h-14 w-fit items-center gap-2 bg-clay px-8 text-[12px] font-semibold uppercase tracking-[.1em] text-ivory transition-colors hover:bg-ivory hover:text-ink'
      >
        Open seller dashboard
        <FiArrowRight aria-hidden='true' className='size-4' />
      </a>
    )
  }

  return <Button link='#apply' label='Apply to sell' type={type} height='h-14' />
}

const FaqItem = ({ item, open, onToggle }) => {
  const baseId = useId()
  const panelId = `${baseId}-answer`
  const buttonId = `${baseId}-question`

  return (
    <li className={`transition-colors ${open ? 'bg-ivory/40' : 'hover:bg-ivory/30'}`}>
      <h3>
        <button
          type='button'
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className='group flex w-full items-center gap-4 px-5 py-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-clay sm:px-6 sm:py-5'
        >
          <span className='min-w-0 flex-1 text-[15px] font-semibold leading-snug'>{item.question}</span>
          <span
            aria-hidden='true'
            className={`grid size-8 shrink-0 place-items-center rounded-full transition-all duration-300 ${
              open ? 'rotate-180 bg-clay text-ivory' : 'bg-ivory text-ink-soft group-hover:text-clay'
            }`}
          >
            <FiChevronDown className='size-4' />
          </span>
        </button>
      </h3>
      <div id={panelId} role='region' aria-labelledby={buttonId} hidden={!open}>
        <p className='max-w-[62ch] px-5 pb-5 text-sm leading-7 text-ink-soft sm:px-6 sm:pb-6 sm:text-[15px]'>{item.answer}</p>
      </div>
    </li>
  )
}

const SellOnOrla = () => {
  const location = useLocation()
  const [openFaq, setOpenFaq] = useState(faqs[0].question)

  // Links to /sell-on-orla#apply land on the form once it has rendered
  useEffect(() => {
    if (location.hash !== '#apply') return
    let tries = 0
    let timer
    const scrollToApply = () => {
      const target = document.getElementById('apply')
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      if (tries < 12) {
        tries += 1
        timer = window.setTimeout(scrollToApply, 50)
      }
    }
    timer = window.setTimeout(scrollToApply, 40)
    return () => window.clearTimeout(timer)
  }, [location.hash, location.key])

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main id='main'>
        {/* 1. Hero */}
        <section className='relative isolate overflow-hidden bg-ink text-ivory'>
          <img
            src={siteImages['boutique-interior']}
            alt='Independent fashion boutique interior with rails of clothing and natural light'
            fetchPriority='high'
            decoding='async'
            className='absolute inset-0 -z-20 size-full object-cover'
          />
          <div
            aria-hidden='true'
            className='absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(var(--ink-rgb),0.92)_0%,rgba(var(--ink-rgb),0.7)_48%,rgba(var(--ink-rgb),0.35)_100%)] max-lg:bg-[linear-gradient(180deg,rgba(var(--ink-rgb),0.55)_0%,rgba(var(--ink-rgb),0.9)_70%)]'
          />

          <Container className='grid min-h-[600px] items-end gap-10 pb-12 pt-24 sm:pb-16 lg:min-h-[660px] lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 lg:pb-20'>
            <div className='min-w-0'>
              <nav aria-label='Breadcrumb' className='mb-8 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory/70'>
                <Link to='/' className='transition-colors hover:text-ivory'>Home</Link>
                <span aria-hidden='true' className='text-clay'>/</span>
                <span className='text-ivory'>Sell on ORLA</span>
              </nav>
              <Eyebrow light>For independent labels</Eyebrow>
              <h1 className='max-w-[11ch] font-display text-[clamp(44px,8vw,92px)] font-semibold leading-[0.94] tracking-[-0.05em]'>
                Sell on <Accent>ORLA.</Accent>
              </h1>
              <p className='mt-6 max-w-[42ch] text-[15px] leading-relaxed text-ivory/85 sm:text-lg'>
                Open your own store, keep your name and prices, and reach shoppers who love independent fashion.
              </p>
              <div className='mt-9 flex flex-wrap items-center gap-x-7 gap-y-4'>
                <ApplyButton />
                <a
                  href='#how-it-works'
                  className='border-b border-ivory/55 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors hover:border-clay hover:text-clay'
                >
                  How it works
                </a>
              </div>
            </div>

            {/* At a glance */}
            <div className='rounded-2xl border border-white/15 bg-ink/55 p-6 backdrop-blur-md sm:p-7'>
              <p className='text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/60'>At a glance</p>
              <ul className='mt-5 grid gap-4'>
                {quickPoints.map(({ icon: Icon, text }) => (
                  <li key={text} className='flex items-center gap-3.5'>
                    <span className='grid size-10 shrink-0 place-items-center rounded-full bg-clay text-ivory'>
                      <Icon aria-hidden='true' className='size-[18px]' strokeWidth={1.7} />
                    </span>
                    <span className='text-sm font-medium leading-snug'>{text}</span>
                  </li>
                ))}
              </ul>
              <p className='mt-6 border-t border-white/10 pt-5 text-xs leading-relaxed text-ivory/65'>
                Four short application steps. Our team reviews every label before its store opens.
              </p>
            </div>
          </Container>
        </section>

        {/* 2. Benefits */}
        <section aria-labelledby='benefits-heading' className='border-b border-line bg-ivory'>
          <Container className='py-14 sm:py-20'>
            <div className='flex flex-wrap items-end justify-between gap-6'>
              <div className='max-w-2xl'>
                <Eyebrow>Why ORLA</Eyebrow>
                <h2 id='benefits-heading' className={heading}>
                  Everything your label <Accent>needs.</Accent>
                </h2>
              </div>
              <p className='max-w-[38ch] text-sm leading-7 text-ink-soft sm:text-[15px]'>
                A store of your own, the tools to run it, and shoppers who come for independent fashion.
              </p>
            </div>

            <ul className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
              {benefits.map(({ icon: Icon, title, text }, index) => (
                <li
                  key={title}
                  className='group relative rounded-2xl border border-line bg-white p-6 transition-colors hover:border-clay/40 sm:p-7'
                >
                  <span aria-hidden='true' className='absolute right-6 top-6 font-editorial text-2xl italic leading-none text-ink/10 sm:right-7 sm:top-7'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className='grid size-12 place-items-center rounded-full bg-clay/10 text-clay transition-colors group-hover:bg-clay group-hover:text-ivory'>
                    <Icon aria-hidden='true' className='size-5' />
                  </span>
                  <h3 className='mt-5 font-display text-xl font-semibold tracking-[-0.025em]'>{title}</h3>
                  <p className='mt-2 text-sm leading-6 text-ink-soft'>{text}</p>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        {/* 3. How it works */}
        <section id='how-it-works' aria-labelledby='steps-heading' className='scroll-mt-24 border-b border-line bg-white'>
          <Container className='py-14 sm:py-20'>
            <div className='mx-auto max-w-2xl text-center'>
              <p className='mb-4 flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay'>
                <span aria-hidden='true' className='h-px w-9 bg-clay' />
                How it works
                <span aria-hidden='true' className='h-px w-9 bg-clay' />
              </p>
              <h2 id='steps-heading' className={heading}>
                From application to <Accent>first order.</Accent>
              </h2>
            </div>

            <ol className='relative mt-12 grid gap-8 lg:grid-cols-5 lg:gap-6'>
              {/* The line joining the steps */}
              <span aria-hidden='true' className='absolute left-[22px] top-2 bottom-2 w-px bg-line lg:left-[10%] lg:right-[10%] lg:top-[22px] lg:bottom-auto lg:h-px lg:w-auto' />
              {steps.map((step, index) => (
                <li key={step.title} className='relative grid grid-cols-[auto_1fr] gap-4 lg:grid-cols-1 lg:justify-items-center lg:text-center'>
                  <span
                    className={`relative z-10 grid size-11 place-items-center rounded-full text-sm font-semibold tabular-nums ${
                      step.highlight ? 'bg-clay text-ivory ring-4 ring-clay/15' : 'border border-line bg-white text-ink'
                    }`}
                  >
                    {step.highlight ? <FiCheck aria-hidden='true' className='size-5' strokeWidth={2.5} /> : index + 1}
                  </span>
                  <div className='min-w-0 pt-1.5 lg:pt-0'>
                    <h3 className='font-display text-lg font-semibold tracking-[-0.02em]'>{step.title}</h3>
                    <p className='mt-1.5 text-sm leading-6 text-ink-soft lg:mx-auto lg:max-w-[24ch]'>{step.text}</p>
                    {step.highlight && (
                      <p className='mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Before you go live</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Container>
        </section>

        {/* 4. Apply */}
        <section id='apply' aria-labelledby='apply-heading' className='scroll-mt-24 border-b border-line bg-ivory'>
          <Container className='py-14 sm:py-20'>
            <div className='grid items-start gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14'>
              <div className='min-w-0 lg:sticky lg:top-28'>
                <Eyebrow>Application</Eyebrow>
                <h2 id='apply-heading' className={heading}>
                  Start your <Accent>application.</Accent>
                </h2>
                <p className='mt-4 max-w-[42ch] text-sm leading-7 text-ink-soft sm:text-[15px]'>
                  Four short steps. Sign in if needed, then tell us about your label. We review every application.
                </p>

                <div className='mt-8 overflow-hidden rounded-2xl border border-line bg-white'>
                  <p className='border-b border-line px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
                    What you will need
                  </p>
                  <ul className='divide-y divide-line'>
                    {needs.map(({ icon: Icon, text }) => (
                      <li key={text} className='flex items-center gap-3.5 px-5 py-4'>
                        <span className='grid size-9 shrink-0 place-items-center rounded-full bg-ivory text-clay'>
                          <Icon aria-hidden='true' className='size-4' strokeWidth={1.7} />
                        </span>
                        <span className='text-sm leading-6'>{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className='min-w-0'>
                <PartnerApplyGate
                  title='Sign in to apply'
                  text='Create an account or sign in, then fill in the seller application on this page.'
                >
                  <SellerApplication />
                </PartnerApplyGate>
              </div>
            </div>
          </Container>
        </section>

        {/* 5. FAQ */}
        <section aria-labelledby='sell-faq-heading' className='border-b border-line bg-white'>
          <Container className='py-14 sm:py-20'>
            <div className='grid items-start gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14'>
              <div className='min-w-0 lg:sticky lg:top-28'>
                <Eyebrow>Questions</Eyebrow>
                <h2 id='sell-faq-heading' className={heading}>
                  Good to <Accent>know.</Accent>
                </h2>
                <p className='mt-4 max-w-[36ch] text-sm leading-7 text-ink-soft sm:text-[15px]'>
                  Straight answers before you apply. Still unsure about something? Send us a message.
                </p>
                <Link
                  to='/contact'
                  className='mt-6 inline-flex items-center gap-2 text-sm font-semibold text-clay transition-colors hover:text-ink'
                >
                  Contact us
                  <FiArrowRight aria-hidden='true' className='size-4' />
                </Link>
              </div>

              <ul className='divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white'>
                {faqs.map(item => (
                  <FaqItem
                    key={item.question}
                    item={item}
                    open={openFaq === item.question}
                    onToggle={() => setOpenFaq(current => (current === item.question ? '' : item.question))}
                  />
                ))}
              </ul>
            </div>
          </Container>
        </section>

        {/* 6. Closing call to action */}
        <section className='relative isolate overflow-hidden bg-ink text-ivory'>
          <img
            src={siteImages['collection-category-banner']}
            alt=''
            loading='lazy'
            decoding='async'
            className='absolute inset-0 -z-20 size-full object-cover opacity-30'
          />
          <div aria-hidden='true' className='absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/50' />
          <Container className='flex flex-col items-start justify-between gap-8 py-14 sm:py-16 lg:flex-row lg:items-end'>
            <div className='max-w-xl'>
              <Eyebrow light>Ready?</Eyebrow>
              <h2 className={heading}>
                Open your store <Accent>on ORLA.</Accent>
              </h2>
              <p className='mt-4 max-w-[44ch] text-sm leading-7 text-ivory/75 sm:text-base'>
                The application has four short steps. Sign in, tell us about your label and our team will review it.
              </p>
            </div>
            <ApplyButton />
          </Container>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default SellOnOrla
