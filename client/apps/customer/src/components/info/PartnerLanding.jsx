import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiCheck, FiChevronDown } from 'react-icons/fi'
import AnnouncementBar from '../layout/AnnouncementBar.jsx'
import Navbar from '../layout/Navbar.jsx'
import Footer from '../layout/Footer.jsx'
import Container from '../common/Container.jsx'
import { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'

// Plain, shared layout for the "Sell on ORLA" and "Deliver with ORLA" pages.
// Each page only supplies its words, icons, image and the apply button.
const SectionTitle = ({ eyebrow, children, intro, center = false }) => (
  <header className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
    <div className={center ? 'flex justify-center' : ''}>
      <Eyebrow>{eyebrow}</Eyebrow>
    </div>
    <h2 className='font-display text-[clamp(30px,4vw,52px)] font-semibold leading-[1.05] tracking-[-0.045em]'>{children}</h2>
    {intro && <p className='mt-4 text-base leading-7 text-ink-soft'>{intro}</p>}
  </header>
)

const PartnerFaqItem = ({ item, open, onToggle }) => {
  const baseId = useId()
  const panelId = `${baseId}-answer`
  const buttonId = `${baseId}-question`

  return (
    <div className='border-b border-line'>
      <h3 className='m-0'>
        <button
          type='button'
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className='flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left font-display text-lg font-semibold tracking-[-0.02em]'
        >
          <span>{item.question}</span>
          <FiChevronDown
            aria-hidden='true'
            className={`size-5 shrink-0 text-clay transition-transform duration-300 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </h3>
      <div id={panelId} role='region' aria-labelledby={buttonId} hidden={!open}>
        <p className='max-w-[64ch] pb-5 text-sm leading-7 text-ink-soft sm:text-base'>
          {item.answer}
        </p>
      </div>
    </div>
  )
}

const PartnerFaqList = ({ faqs }) => {
  const [openKey, setOpenKey] = useState('')

  return (
    <div className='mt-10 border-t border-line'>
      {faqs.map(item => (
        <PartnerFaqItem
          key={item.question}
          item={item}
          open={openKey === item.question}
          onToggle={() =>
            setOpenKey(current =>
              current === item.question ? '' : item.question
            )
          }
        />
      ))}
    </div>
  )
}

const PartnerLanding = ({ crumb, eyebrow, title, intro, image, imageAlt, quickPoints, benefits, steps, needs, needsTitle, faqs, apply, ctaTitle, ctaText }) => (
  <>
    <AnnouncementBar />
    <Navbar />
    <main id='main'>
      {/* 1. Hero: words on the left, picture on the right */}
      <section className='border-b border-line bg-ivory'>
        <Container className='grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-20'>
          <div>
            <nav aria-label='Breadcrumb' className='mb-6 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-soft'>
              <Link to='/' className='transition-colors hover:text-ink'>Home</Link>
              <span aria-hidden='true'>/</span>
              <span className='text-ink'>{crumb}</span>
            </nav>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className='font-display text-[clamp(40px,6vw,84px)] font-semibold leading-[0.98] tracking-[-0.05em]'>{title}</h1>
            <p className='mt-6 max-w-[46ch] text-base leading-7 text-ink-soft sm:text-lg'>{intro}</p>
            <ul className='mt-6 grid gap-3'>
              {quickPoints.map(point => (
                <li key={point} className='flex items-center gap-3 text-sm font-medium'>
                  <span className='grid size-6 shrink-0 place-items-center rounded-full bg-clay text-white'>
                    <FiCheck aria-hidden='true' className='size-3.5' />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <div className='mt-9 flex flex-wrap items-center gap-6'>
              {apply('orange')}
              <a href='#how-it-works' className='border-b border-ink pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors hover:border-clay hover:text-clay'>
                How it works
              </a>
            </div>
          </div>

          <div className='editorial-image aspect-[4/3] overflow-hidden rounded-tr-[96px] bg-stone lg:aspect-[5/4]'>
            <img src={image} alt={imageAlt} className='size-full object-cover' />
          </div>
        </Container>
      </section>

      {/* 2. Benefits: six simple cards */}
      <section className='home-section'>
        <Container>
          <SectionTitle eyebrow='Benefits' center>
            Why people <Accent>choose us.</Accent>
          </SectionTitle>
          <ul className='mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {benefits.map(benefit => (
              <li key={benefit.title} className='border border-line bg-white p-7 transition-colors hover:border-ink'>
                <span className='grid size-12 place-items-center rounded-full bg-ivory text-clay'>
                  <benefit.icon aria-hidden='true' className='size-5' />
                </span>
                <h3 className='mt-5 font-display text-xl font-semibold tracking-[-0.02em]'>{benefit.title}</h3>
                <p className='mt-2 text-sm leading-6 text-ink-soft'>{benefit.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 3. Steps in one row */}
      <section id='how-it-works' className='home-section scroll-mt-24 border-y border-line bg-white'>
        <Container>
          <SectionTitle eyebrow='How it works' center>
            Simple, in <Accent>four steps.</Accent>
          </SectionTitle>
          <ol className='mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0'>
            {steps.map((step, index) => (
              <li key={step.title} className='relative lg:pr-6'>
                <div className='flex items-center'>
                  <span className='grid size-14 shrink-0 place-items-center rounded-full border border-clay bg-white font-editorial text-3xl italic leading-none text-clay'>
                    {index + 1}
                  </span>
                  {/* Dotted line that joins this step to the next one */}
                  {index < steps.length - 1 && (
                    <span aria-hidden='true' className='ml-3 hidden flex-1 border-t-2 border-dotted border-clay/50 lg:block' />
                  )}
                </div>
                <h3 className='mt-6 font-display text-xl font-semibold tracking-[-0.02em]'>{step.title}</h3>
                <p className='mt-2 max-w-[30ch] text-sm leading-6 text-ink-soft'>{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 4. What you need, next to the apply box */}
      <section className='home-section'>
        <Container className='grid gap-6 lg:grid-cols-[1.2fr_0.8fr]'>
          <div className='border border-line bg-white p-7 sm:p-10'>
            <SectionTitle eyebrow='Before you apply'>{needsTitle}</SectionTitle>
            <ul className='mt-8 grid gap-4'>
              {needs.map(need => (
                <li key={need} className='flex items-start gap-3 text-sm leading-6 sm:text-base'>
                  <FiCheck aria-hidden='true' className='mt-1 size-5 shrink-0 text-clay' />
                  {need}
                </li>
              ))}
            </ul>
          </div>

          <div className='flex flex-col justify-between gap-10 bg-ink p-7 text-ivory sm:p-10'>
            <div>
              <Eyebrow light>Ready?</Eyebrow>
              <h2 className='font-display text-[clamp(30px,3.6vw,48px)] font-semibold leading-[1.05] tracking-[-0.045em]'>{ctaTitle}</h2>
              <p className='mt-4 text-sm leading-6 text-ivory/75 sm:text-base'>{ctaText}</p>
            </div>
            <div>{apply('light')}</div>
          </div>
        </Container>
      </section>

      {/* 5. Questions */}
      <section className='home-section border-t border-line bg-white'>
        <Container size='narrow'>
          <SectionTitle eyebrow='Questions' center>
            Good to <Accent>know.</Accent>
          </SectionTitle>
          <PartnerFaqList faqs={faqs} />
          <p className='mt-8 text-center text-sm text-ink-soft'>
            Still have a question? <Link to='/contact' className='font-semibold text-ink underline underline-offset-4'>Contact us</Link>
          </p>
        </Container>
      </section>
    </main>
    <Footer />
  </>
)

export default PartnerLanding
