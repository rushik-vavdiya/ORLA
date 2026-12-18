import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FiArrowRight,
  FiArrowUpRight,
  FiChevronDown,
  FiClock,
  FiPackage,
  FiRefreshCw,
  FiSearch,
  FiShoppingBag,
  FiTag,
  FiTruck,
  FiUser,
  FiX
} from 'react-icons/fi'
import { TbRuler2 } from 'react-icons/tb'
import InfoPage, { Accent } from '../../layouts/InfoPage.jsx'
import Container from '../../components/common/Container.jsx'

const faqSections = [
  {
    id: 'orders',
    title: 'Orders & shipping',
    icon: FiPackage,
    questions: [
      { question: 'Can I shop from more than one label in one order?', answer: 'Yes. Add pieces from different labels to your bag and check out once.' },
      { question: 'How do I place an order?', answer: 'Add items to your bag, choose a delivery address on the checkout page, review the summary and select Place order.' },
      { question: 'How much is shipping?', answer: 'A single delivery charge applies per order. It is shown in your order summary before you place the order.' },
      { question: 'What happens after I place an order?', answer: 'Your order number appears straight away and the order is marked as pending until the seller confirms and prepares it.' },
      { question: 'Which currency are prices shown in?', answer: 'Prices are shown in US dollars. You can change the currency in the bottom left corner. Payment is always charged in Indian rupees, and the checkout shows the rupee amount before you pay.' }
    ]
  },
  {
    id: 'returns',
    title: 'Returns & sizing',
    icon: TbRuler2,
    questions: [
      { question: 'Can I return or exchange an item?', answer: 'Return and exchange eligibility depends on the item and label. Check the product details and our Returns page, and contact us before sending anything back.' },
      { question: 'How do I find my size?', answer: 'Each product page lists available sizes and fit notes. Our Size guide explains how to take your measurements.' },
      { question: 'What if my item arrives damaged?', answer: 'Keep the item and its packaging, then contact us with your order number and a short description of the problem.' }
    ]
  },
  {
    id: 'account',
    title: 'Your account',
    icon: FiUser,
    questions: [
      { question: 'Do I need an account to shop?', answer: 'You can browse and add items to your bag without an account. Sign in to save a wishlist, keep addresses, and place orders.' },
      { question: 'How do I save a product?', answer: 'Select the Wishlist icon on a product. You will be asked to sign in if needed.' },
      { question: 'How do I add or change an address?', answer: 'Open your Profile, then Addresses, to add, edit or choose a default address.' }
    ]
  },
  {
    id: 'selling',
    title: 'Selling on ORLA',
    icon: FiTag,
    questions: [
      { question: 'How can my label sell on ORLA?', answer: 'Create an account, then complete the Sell on ORLA application with your store details and address. Our team reviews every application.' },
      { question: 'Where do I manage my seller account?', answer: 'Once approved, sign in and open the Vendor dashboard from the navigation.' }
    ]
  }
]

const totalQuestions = faqSections.reduce((count, section) => count + section.questions.length, 0)
const firstKey = `${faqSections[0].id}:0`

const quickLinks = [
  { label: 'Shipping', to: '/shipping', icon: FiTruck },
  { label: 'Returns', to: '/returns', icon: FiRefreshCw },
  { label: 'Size guide', to: '/size-guide', icon: TbRuler2 },
  { label: 'My orders', to: '/profile/orders', icon: FiShoppingBag }
]

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Marks the searched words inside a question or answer
const Highlight = ({ text, term }) => {
  if (!term) return text
  const parts = text.split(new RegExp(`(${escapeRegExp(term)})`, 'gi'))
  return parts.map((part, index) =>
    part.toLowerCase() === term.toLowerCase()
      ? <mark key={index} className='rounded-sm bg-clay/15 px-0.5 text-ink'>{part}</mark>
      : part
  )
}

const FaqItem = ({ item, term, open, onToggle }) => {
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
          <span className={`min-w-0 flex-1 text-[15px] font-semibold leading-snug ${open ? 'text-ink' : 'text-ink/85 group-hover:text-ink'}`}>
            <Highlight text={item.question} term={term} />
          </span>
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
        <p className='max-w-[62ch] px-5 pb-5 text-sm leading-7 text-ink-soft sm:px-6 sm:pb-6 sm:text-[15px]'>
          <Highlight text={item.answer} term={term} />
        </p>
      </div>
    </li>
  )
}

const TopicChip = ({ active, onClick, icon: Icon, label, count }) => (
  <button
    type='button'
    onClick={onClick}
    aria-pressed={active}
    className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
      active ? 'border-ink bg-ink text-ivory' : 'border-line bg-white text-ink hover:border-ink/40'
    }`}
  >
    {Icon && <Icon aria-hidden='true' className={`size-4 ${active ? 'text-ivory' : 'text-clay'}`} />}
    {label}
    <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${active ? 'bg-white/15' : 'bg-ivory text-ink-soft'}`}>
      {count}
    </span>
  </button>
)

const Faq = () => {
  const [query, setQuery] = useState('')
  const [activeSection, setActiveSection] = useState('all')
  // Without a search these are the open answers; while searching, every match is open
  // and these are the ones closed again
  const [toggled, setToggled] = useState(() => new Set([firstKey]))

  const term = query.trim()
  const searchTerm = term.toLowerCase()

  const sections = faqSections
    .filter(section => activeSection === 'all' || section.id === activeSection)
    .map(section => ({
      ...section,
      items: section.questions
        .map((item, index) => ({ ...item, key: `${section.id}:${index}` }))
        .filter(item => !searchTerm || `${item.question} ${item.answer}`.toLowerCase().includes(searchTerm))
    }))
    .filter(section => section.items.length > 0)

  const visibleCount = sections.reduce((count, section) => count + section.items.length, 0)

  const handleSearch = value => {
    setQuery(value)
    setToggled(new Set())
  }

  const toggle = key =>
    setToggled(current => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const isOpen = key => (term ? !toggled.has(key) : toggled.has(key))

  const clearFilters = () => {
    handleSearch('')
    setActiveSection('all')
  }

  return (
    <InfoPage
      eyebrow='Here to help'
      crumb='FAQ'
      title={<>Frequently <Accent>asked.</Accent></>}
      intro='Clear answers about ordering, delivery, returns, your account and selling on ORLA.'
    >
      {/* Search and topics */}
      <section aria-labelledby='faq-search-heading' className='border-b border-line bg-white'>
        <Container className='py-12 sm:py-14'>
          <div className='mx-auto max-w-3xl text-center'>
            <p className='mb-4 flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay'>
              <span aria-hidden='true' className='h-px w-9 bg-clay' />
              Help centre
              <span aria-hidden='true' className='h-px w-9 bg-clay' />
            </p>
            <h2
              id='faq-search-heading'
              className='font-display text-[clamp(30px,4vw,44px)] font-semibold leading-[1.05] tracking-[-0.045em]'
            >
              How can we <Accent>help?</Accent>
            </h2>

            <div className='relative mx-auto mt-7 max-w-xl'>
              <label htmlFor='faq-search' className='sr-only'>Search questions</label>
              <FiSearch aria-hidden='true' className='pointer-events-none absolute left-5 top-1/2 size-[18px] -translate-y-1/2 text-ink-soft' />
              <input
                id='faq-search'
                type='search'
                value={query}
                onChange={event => handleSearch(event.target.value)}
                placeholder='Search, e.g. shipping, size, return'
                className='h-14 w-full rounded-full border border-line bg-ivory/50 pl-13 pr-12 text-[15px] outline-none transition [&::-webkit-search-cancel-button]:hidden placeholder:text-ink-soft/70 hover:border-ink/30 focus:border-clay focus:bg-white focus:ring-4 focus:ring-clay/10'
              />
              {query && (
                <button
                  type='button'
                  onClick={() => handleSearch('')}
                  aria-label='Clear search'
                  className='absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-soft transition-colors hover:bg-ivory hover:text-ink'
                >
                  <FiX aria-hidden='true' className='size-4' />
                </button>
              )}
            </div>
          </div>

          <nav aria-label='FAQ topics' className='mt-7 flex flex-wrap justify-center gap-2'>
            <TopicChip
              active={activeSection === 'all'}
              onClick={() => setActiveSection('all')}
              label='All topics'
              count={totalQuestions}
            />
            {faqSections.map(section => (
              <TopicChip
                key={section.id}
                active={activeSection === section.id}
                onClick={() => setActiveSection(section.id)}
                icon={section.icon}
                label={section.title}
                count={section.questions.length}
              />
            ))}
          </nav>
        </Container>
      </section>

      {/* Answers */}
      <section aria-label='Questions and answers' className='bg-ivory'>
        <Container className='py-12 sm:py-16'>
          <div className='grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10 xl:gap-14'>
            <div className='min-w-0'>
              <p role='status' aria-live='polite' className='mb-5 text-sm text-ink-soft'>
                {term
                  ? <>{visibleCount} {visibleCount === 1 ? 'answer' : 'answers'} for “<span className='font-medium text-ink'>{term}</span>”</>
                  : <>{visibleCount} {visibleCount === 1 ? 'question' : 'questions'}</>}
              </p>

              {sections.length === 0 ? (
                <div className='rounded-2xl border border-dashed border-ink/25 bg-white px-6 py-14 text-center'>
                  <span className='mx-auto grid size-12 place-items-center rounded-full bg-ivory text-clay'>
                    <FiSearch aria-hidden='true' className='size-5' />
                  </span>
                  <p className='mt-4 font-semibold'>No answers found</p>
                  <p className='mx-auto mt-1 max-w-[40ch] text-sm text-ink-soft'>
                    Try other words, look in all topics, or send us your question.
                  </p>
                  <div className='mt-6 flex flex-wrap justify-center gap-3'>
                    <button
                      type='button'
                      onClick={clearFilters}
                      className='inline-flex min-h-11 items-center rounded-full border border-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-ivory'
                    >
                      Show all questions
                    </button>
                    <Link
                      to='/contact'
                      className='inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay'
                    >
                      Contact us
                    </Link>
                  </div>
                </div>
              ) : (
                <div className='grid gap-6'>
                  {sections.map(section => {
                    const Icon = section.icon
                    return (
                      <section
                        key={section.id}
                        aria-labelledby={`faq-${section.id}`}
                        className='overflow-hidden rounded-2xl border border-line bg-white'
                      >
                        <div className='flex items-center gap-3.5 border-b border-line px-5 py-4 sm:px-6'>
                          <span className='grid size-10 shrink-0 place-items-center rounded-full bg-clay/10 text-clay'>
                            <Icon aria-hidden='true' className='size-[18px]' />
                          </span>
                          <h2 id={`faq-${section.id}`} className='min-w-0 flex-1 font-display text-xl font-semibold tracking-[-0.03em]'>
                            {section.title}
                          </h2>
                          <span className='text-xs tabular-nums text-ink-soft'>
                            {section.items.length} {section.items.length === 1 ? 'question' : 'questions'}
                          </span>
                        </div>
                        <ul className='divide-y divide-line'>
                          {section.items.map(item => (
                            <FaqItem
                              key={item.key}
                              item={item}
                              term={term}
                              open={isOpen(item.key)}
                              onToggle={() => toggle(item.key)}
                            />
                          ))}
                        </ul>
                      </section>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Help */}
            <aside className='grid gap-4 lg:sticky lg:top-28'>
              <div className='overflow-hidden rounded-2xl bg-ink text-ivory'>
                <div className='p-6'>
                  <p className='font-display text-2xl font-semibold leading-tight tracking-[-0.03em]'>
                    Can’t find <Accent>an answer?</Accent>
                  </p>
                  <p className='mt-3 text-sm leading-relaxed text-ivory/70'>
                    Send us a message and our care team will help.
                  </p>
                  <Link
                    to='/contact'
                    className='mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-ivory px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-clay hover:text-ivory'
                  >
                    Contact us
                    <FiArrowRight aria-hidden='true' className='size-4' />
                  </Link>
                </div>
                <p className='flex items-center gap-2 border-t border-white/10 px-6 py-3.5 text-xs text-ivory/70'>
                  <FiClock aria-hidden='true' className='size-3.5 shrink-0 text-clay' />
                  Monday to Saturday · reply within one working day
                </p>
              </div>

              <nav aria-label='Helpful pages' className='overflow-hidden rounded-2xl border border-line bg-white'>
                <p className='border-b border-line px-5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
                  Helpful pages
                </p>
                <ul className='divide-y divide-line'>
                  {quickLinks.map(({ label, to, icon: Icon }) => (
                    <li key={to}>
                      <Link to={to} className='group flex items-center gap-3 px-5 py-3.5 text-sm transition-colors hover:bg-ivory/50'>
                        <Icon aria-hidden='true' className='size-4 text-clay' />
                        <span className='flex-1 font-medium'>{label}</span>
                        <FiArrowUpRight aria-hidden='true' className='size-4 text-ink-soft transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-clay' />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <Link
                to='/sell-on-orla#apply'
                className='group flex items-center gap-4 rounded-2xl border border-line bg-white p-5 transition-colors hover:border-clay/50'
              >
                <span className='min-w-0 flex-1'>
                  <span className='block text-sm font-semibold'>Have a label of your own?</span>
                  <span className='block text-xs text-ink-soft'>Apply to sell on ORLA</span>
                </span>
                <span className='grid size-9 shrink-0 place-items-center rounded-full bg-clay text-ivory transition-transform group-hover:translate-x-0.5'>
                  <FiArrowRight aria-hidden='true' className='size-4' />
                </span>
              </Link>
            </aside>
          </div>
        </Container>
      </section>
    </InfoPage>
  )
}

export default Faq
