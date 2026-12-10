import { Link } from 'react-router-dom'
import AnnouncementBar from '../components/home/AnnouncementBar.jsx'
import Footer from '../components/home/Footer.jsx'
import Navbar from '../components/home/Navbar.jsx'
import Container from '../components/ui/Container.jsx'
import PageHero from '../components/ui/PageHero.jsx'
import Reveal from '../components/ui/Reveal.jsx'

const faqSections = [
  {
    title: 'About ORLA',
    questions: [
      {
        question: 'What is ORLA?',
        answer:
          'ORLA brings independent fashion labels together in one considered marketplace, making it easier to discover distinctive pieces and the people behind them.'
      },
      {
        question: 'Which labels can I find here?',
        answer:
          'Our collection features independent labels selected for their point of view. Browse Women, Men or Shop all to explore the current edit.'
      }
    ]
  },
  {
    title: 'Shopping',
    questions: [
      {
        question: 'Can I shop from more than one label in one order?',
        answer:
          'Yes. ORLA brings pieces from different labels together in one shopping experience, so you can add items to your bag and check out in one place.'
      },
      {
        question: 'How do I find a particular piece?',
        answer:
          'Use Search in the navigation or browse the Women, Men and Shop all collections. Product availability and options are shown on each product page.'
      },
      {
        question: 'How much is shipping?',
        answer:
          'Shipping charges are included in the order total shown at checkout before you place your order.'
      },
      {
        question: 'Can I return or exchange an item?',
        answer:
          'Return and exchange eligibility can depend on the item and label. Please review the information provided with the product and your order before arranging a return.'
      }
    ]
  },
  {
    title: 'Your account',
    questions: [
      {
        question: 'Do I need an account to shop?',
        answer:
          'You can explore the site without signing in. Sign in or create an account to use account features such as your wishlist and saved delivery addresses.'
      },
      {
        question: 'How do I save a product?',
        answer:
          'Select Wishlist on a product or in the navigation. You will be asked to sign in if you are not already signed in.'
      }
    ]
  },
  {
    title: 'For independent labels',
    questions: [
      {
        question: 'How can my label sell on ORLA?',
        answer:
          'Start with the Sell on ORLA application. Share your label and store details; our team will review your application and get back to you.'
      },
      {
        question: 'Where can I manage my seller account?',
        answer:
          'After your seller account is approved, sign in and open the Vendor dashboard from the site navigation.'
      }
    ]
  }
]

const slugOf = title => title.toLowerCase().replaceAll(' ', '-')

const Faq = () => (
  <>
    <AnnouncementBar />
    <Navbar />
    <main id='main'>
      <PageHero
        compact
        eyebrow='Here to help'
        crumb='FAQ'
        title={
          <>
            Frequently{' '}
            <em className='font-editorial text-[1.1em] font-normal italic tracking-[-0.03em] text-clay'>asked.</em>
          </>
        }
        intro='A few helpful details about discovering independent labels, shopping with ORLA and joining our community.'
        image='/images/editorial/tailoring-flatlay.jpg'
        imageAlt='A camel blazer, ivory shirt and loafers laid out on travertine'
        position='center 40%'
      />

      <Container className='py-16 sm:py-24'>
        <div className='grid gap-12 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-20'>
          <aside className='h-fit lg:sticky lg:top-28'>
            <p className='text-[10px] font-semibold uppercase tracking-[0.18em] text-clay'>On this page</p>
            <nav aria-label='FAQ sections' className='mt-5 flex gap-2 overflow-x-auto pb-2 lg:grid lg:gap-0 lg:overflow-visible lg:border-l lg:border-line lg:pb-0'>
              {faqSections.map((section, index) => (
                <a
                  key={section.title}
                  href={`#${slugOf(section.title)}`}
                  className='flex shrink-0 items-center gap-3 border border-line px-4 py-2 text-sm text-ink-soft transition-colors hover:border-clay hover:text-clay lg:border-0 lg:px-5 lg:py-3'
                >
                  <span className='font-editorial text-base italic text-clay/70'>{String(index + 1).padStart(2, '0')}</span>
                  {section.title}
                </a>
              ))}
            </nav>
          </aside>

          <div className='min-w-0'>
            {faqSections.map((section, index) => (
              <Reveal as='section' key={section.title} id={slugOf(section.title)} className='mb-16 scroll-mt-28 last:mb-0'>
                <div className='mb-6 flex items-baseline gap-5'>
                  <span className='font-editorial text-5xl italic leading-none text-clay/70'>{String(index + 1).padStart(2, '0')}</span>
                  <h2 className='font-display text-[clamp(26px,3.2vw,38px)] font-semibold tracking-[-0.04em]'>{section.title}</h2>
                </div>
                <div className='border-t border-ink/80'>
                  {section.questions.map(item => (
                    <details key={item.question} className='group border-b border-line transition-colors open:bg-white'>
                      <summary className='flex cursor-pointer list-none items-center justify-between gap-5 px-1 py-6 text-left text-[16px] font-medium transition-colors marker:hidden hover:text-clay sm:px-4'>
                        {item.question}
                        <span
                          aria-hidden='true'
                          className='grid size-9 shrink-0 place-items-center rounded-full border border-line text-lg font-normal transition-all duration-300 group-open:rotate-45 group-open:border-clay group-open:bg-clay group-open:text-white'
                        >
                          +
                        </span>
                      </summary>
                      <p className='max-w-[72ch] px-1 pb-6 pr-14 text-sm leading-7 text-ink-soft sm:px-4'>{item.answer}</p>
                    </details>
                  ))}
                </div>
              </Reveal>
            ))}

            <Reveal className='relative isolate mt-4 overflow-hidden bg-ink p-8 text-ivory sm:p-12'>
              <img src='/images/editorial/boutique-interior.jpg' alt='' loading='lazy' className='absolute inset-0 -z-20 size-full object-cover opacity-40' />
              <div className='absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-ink/30' />
              <div className='flex flex-wrap items-end justify-between gap-6'>
                <div>
                  <h2 className='font-display text-[clamp(26px,3.4vw,40px)] font-semibold tracking-[-0.04em]'>
                    Still looking for <em className='font-editorial text-[1.1em] font-normal italic text-clay'>an answer?</em>
                  </h2>
                  <p className='mt-2 max-w-[44ch] text-sm text-ivory/75'>
                    Get to know the marketplace and the independent labels behind it.
                  </p>
                </div>
                <Link
                  to='/about'
                  className='inline-flex min-h-12 items-center border border-ivory px-7 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors hover:bg-ivory hover:text-ink'
                >
                  About ORLA
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </Container>
    </main>
    <Footer />
  </>
)

export default Faq
