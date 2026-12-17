import { useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiSearch } from 'react-icons/fi'
import InfoPage, { Accent } from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'
import Reveal from '../../components/common/Reveal.jsx'
import { siteImages } from '@shared/assets/cloudImages.js'

const boutiqueInteriorImage = siteImages['boutique-interior']

const faqSections = [
  {
    title: 'Orders & shipping',
    questions: [
      { question: 'Can I shop from more than one label in one order?', answer: 'Yes. Add pieces from different labels to your bag and check out once.' },
      { question: 'How do I place an order?', answer: 'Add items to your bag, choose a delivery address on the checkout page, review the summary and select Place order.' },
      { question: 'How much is shipping?', answer: 'A single delivery charge applies per order. It is shown in your order summary before you place the order.' },
      { question: 'What happens after I place an order?', answer: 'Your order number appears straight away and the order is marked as pending until the seller confirms and prepares it.' },
      { question: 'Which currency are prices shown in?', answer: 'Prices are shown in US dollars. You can change the currency in the bottom left corner.' }
    ]
  },
  {
    title: 'Returns & sizing',
    questions: [
      { question: 'Can I return or exchange an item?', answer: 'Return and exchange eligibility depends on the item and label. Check the product details and our Returns page, and contact us before sending anything back.' },
      { question: 'How do I find my size?', answer: 'Each product page lists available sizes and fit notes. Our Size guide explains how to take your measurements.' },
      { question: 'What if my item arrives damaged?', answer: 'Keep the item and its packaging, then contact us with your order number and a short description of the problem.' }
    ]
  },
  {
    title: 'Your account',
    questions: [
      { question: 'Do I need an account to shop?', answer: 'You can browse and add items to your bag without an account. Sign in to save a wishlist, keep addresses, and place orders.' },
      { question: 'How do I save a product?', answer: 'Select the Wishlist icon on a product. You will be asked to sign in if needed.' },
      { question: 'How do I add or change an address?', answer: 'Open your Profile, then Addresses, to add, edit or choose a default address.' }
    ]
  },
  {
    title: 'Selling on ORLA',
    questions: [
      { question: 'How can my label sell on ORLA?', answer: 'Create an account, then complete the Sell on ORLA application with your store details and address. Our team reviews every application.' },
      { question: 'Where do I manage my seller account?', answer: 'Once approved, sign in and open the Vendor dashboard from the navigation.' }
    ]
  }
]

const FaqItem = ({ item, open, onToggle }) => {
  const baseId = useId()
  const panelId = `${baseId}-answer`
  const buttonId = `${baseId}-question`

  return (
    <div className='border-b border-line transition-colors'>
      <h3 className='m-0'>
        <button
          type='button'
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className={`flex w-full cursor-pointer list-none items-center justify-between gap-5 px-1 py-5 text-left text-[16px] font-medium hover:text-clay sm:px-4 ${
            open ? 'bg-white' : ''
          }`}
        >
          <span>{item.question}</span>
          <span
            aria-hidden='true'
            className={`grid size-9 shrink-0 place-items-center rounded-full border border-line text-lg transition-all duration-300 ${
              open ? 'rotate-45 border-clay bg-clay text-white' : ''
            }`}
          >
            +
          </span>
        </button>
      </h3>
      <div
        id={panelId}
        role='region'
        aria-labelledby={buttonId}
        hidden={!open}
        className={open ? 'bg-white' : undefined}
      >
        <p className='max-w-[72ch] px-1 pb-6 pr-14 text-sm leading-7 text-ink-soft sm:px-4'>
          {item.answer}
        </p>
      </div>
    </div>
  )
}

const Faq = () => {
  const [query, setQuery] = useState('')
  const [openKey, setOpenKey] = useState('')

  const sections = useMemo(() => {
    const term = query.trim().toLowerCase()
    return faqSections
      .map(section => ({
        ...section,
        questions: section.questions.filter(
          item =>
            !term ||
            `${item.question} ${item.answer}`.toLowerCase().includes(term)
        )
      }))
      .filter(section => section.questions.length > 0)
  }, [query])

  return (
    <InfoPage
      eyebrow='Here to help'
      crumb='FAQ'
      title={<>Frequently <Accent>asked.</Accent></>}
      intro='Clear answers about ordering, delivery, returns, your account and selling on ORLA.'
    >
      <Container className='py-14 sm:py-24'>
        <div className='mx-auto max-w-4xl'>
          <label className='relative block'>
            <span className='sr-only'>Search questions</span>
            <FiSearch aria-hidden='true' className='absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-soft' />
            <input
              type='search'
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder='Search questions…'
              className='min-h-13 w-full border border-line bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-clay focus:ring-2 focus:ring-clay/15'
            />
          </label>

          {sections.length === 0 && (
            <p
              role='status'
              aria-live='polite'
              className='mt-8 border border-dashed border-ink/25 bg-white px-6 py-12 text-center text-sm text-ink-soft'
            >
              No questions match your search. Try different words or contact us.
            </p>
          )}

          {sections.map((section, index) => (
            <Reveal as='section' key={section.title} className='mt-12' aria-labelledby={`faq-section-${index}`}>
              <div className='mb-5 flex items-baseline gap-5'>
                <span className='font-editorial text-5xl italic leading-none text-clay/70'>{String(index + 1).padStart(2, '0')}</span>
                <h2 id={`faq-section-${index}`} className='font-display text-[clamp(24px,3vw,34px)] font-semibold tracking-[-0.04em]'>{section.title}</h2>
              </div>
              <div className='border-t border-ink/80'>
                {section.questions.map(item => {
                  const key = `${section.title}:${item.question}`
                  return (
                    <FaqItem
                      key={key}
                      item={item}
                      open={openKey === key}
                      onToggle={() =>
                        setOpenKey(current => (current === key ? '' : key))
                      }
                    />
                  )
                })}
              </div>
            </Reveal>
          ))}

          <Reveal className='relative isolate mt-16 overflow-hidden bg-ink p-8 text-ivory sm:p-12'>
            <img src={boutiqueInteriorImage} alt='' loading='lazy' className='absolute inset-0 -z-20 size-full object-cover opacity-40' />
            <div className='absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-ink/30' />
            <div className='flex flex-wrap items-end justify-between gap-6'>
              <div>
                <h2 className='font-display text-[clamp(26px,3.4vw,40px)] font-semibold tracking-[-0.04em]'>
                  Still looking for <Accent>an answer?</Accent>
                </h2>
                <p className='mt-2 max-w-[44ch] text-sm text-ivory/75'>Customer care is available Monday to Saturday.</p>
              </div>
              <Link to='/contact' className='inline-flex min-h-12 items-center border border-ivory px-7 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors hover:bg-ivory hover:text-ink'>
                Contact us
              </Link>
            </div>
          </Reveal>
        </div>
      </Container>
    </InfoPage>
  )
}

export default Faq
