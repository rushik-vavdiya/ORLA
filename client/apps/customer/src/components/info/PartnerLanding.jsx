import { useEffect, useId, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FiCheck } from 'react-icons/fi'
import AnnouncementBar from '../layout/AnnouncementBar.jsx'
import Navbar from '../layout/Navbar.jsx'
import Footer from '../layout/Footer.jsx'
import Container from '../common/Container.jsx'
import { Accent, Eyebrow } from '../../layouts/InfoPage.jsx'

const SectionTitle = ({ eyebrow, children, intro, center = false }) => (
  <header className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
    <div className={center ? 'flex justify-center' : ''}>
      <Eyebrow>{eyebrow}</Eyebrow>
    </div>
    <h2 className='font-display text-[clamp(28px,4vw,48px)] font-semibold leading-[1.05] tracking-[-0.045em]'>
      {children}
    </h2>
    {intro && <p className='mt-4 text-base leading-7 text-ink-soft'>{intro}</p>}
  </header>
)

const PartnerFaqItem = ({ item, index, open, onToggle }) => {
  const baseId = useId()
  const panelId = `${baseId}-answer`
  const buttonId = `${baseId}-question`
  const number = String(index + 1).padStart(2, '0')

  return (
    <div
      className={`border-b border-line transition-colors first:border-t ${
        open ? 'bg-white' : 'hover:bg-white/80'
      }`}
    >
      <h3 className='m-0'>
        <button
          type='button'
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className='group flex w-full cursor-pointer items-start gap-3 px-3 py-4 text-left sm:gap-5 sm:px-5 sm:py-5'
        >
          <span
            aria-hidden='true'
            className={`mt-0.5 font-editorial text-lg italic leading-none transition-colors sm:text-xl ${
              open ? 'text-clay' : 'text-ink/25 group-hover:text-clay/70'
            }`}
          >
            {number}
          </span>
          <span className='min-w-0 flex-1 font-display text-[15px] font-semibold leading-snug tracking-[-0.02em] sm:text-lg'>
            {item.question}
          </span>
          <span
            aria-hidden='true'
            className={`mt-0.5 grid size-8 shrink-0 place-items-center border text-base leading-none transition-all duration-300 sm:size-9 sm:text-lg ${
              open
                ? 'rotate-45 border-clay bg-clay text-ivory'
                : 'border-line text-ink group-hover:border-clay group-hover:text-clay'
            }`}
          >
            +
          </span>
        </button>
      </h3>
      <div id={panelId} role='region' aria-labelledby={buttonId} hidden={!open}>
        <p className='max-w-[58ch] px-3 pb-5 pl-10 text-sm leading-7 text-ink-soft sm:px-5 sm:pb-6 sm:pl-[3.75rem]'>
          {item.answer}
        </p>
      </div>
    </div>
  )
}

const PartnerFaqList = ({ faqs }) => {
  const [openKey, setOpenKey] = useState(faqs[0]?.question ?? '')

  return (
    <div className='h-fit min-w-0 border-x border-line bg-white/60'>
      {faqs.map((item, index) => (
        <PartnerFaqItem
          key={item.question}
          item={item}
          index={index}
          open={openKey === item.question}
          onToggle={() =>
            setOpenKey(current => (current === item.question ? '' : item.question))
          }
        />
      ))}
    </div>
  )
}

const PartnerLanding = ({
  crumb,
  eyebrow,
  title,
  intro,
  image,
  imageAlt,
  imagePosition = 'center',
  faqImage,
  faqImageAlt,
  quickPoints,
  benefits,
  steps,
  needs,
  needsTitle,
  faqs,
  apply,
  applyForm,
  applyTitle = (
    <>
      Start your <Accent>application.</Accent>
    </>
  ),
  applyIntro = 'Four short steps. Sign in if needed, then tell us about you — we review every application.',
  ctaTitle,
  ctaText
}) => {
  const location = useLocation()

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
        <section className='relative isolate min-h-[78svh] overflow-hidden bg-ink text-ivory sm:min-h-[560px] lg:min-h-[640px]'>
          <img
            src={image}
            alt={imageAlt}
            fetchPriority='high'
            decoding='async'
            className='absolute inset-0 -z-20 size-full object-cover'
            style={{ objectPosition: imagePosition }}
          />
          <div
            aria-hidden='true'
            className='absolute inset-0 -z-10 bg-[linear-gradient(105deg,rgba(var(--ink-rgb),0.9)_0%,rgba(var(--ink-rgb),0.64)_45%,rgba(var(--ink-rgb),0.28)_100%)] max-sm:bg-[linear-gradient(180deg,rgba(var(--ink-rgb),0.45)_0%,rgba(var(--ink-rgb),0.82)_58%,rgba(var(--ink-rgb),0.94)_100%)]'
          />

          <Container className='relative flex min-h-[78svh] flex-col justify-end pb-10 pt-24 sm:min-h-[560px] sm:pb-14 sm:pt-28 lg:min-h-[640px] lg:pb-16'>
            <nav
              aria-label='Breadcrumb'
              className='mb-6 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory/70 sm:mb-8'
            >
              <Link to='/' className='transition-colors hover:text-ivory'>
                Home
              </Link>
              <span aria-hidden='true' className='text-clay'>
                /
              </span>
              <span className='text-ivory'>{crumb}</span>
            </nav>

            <Eyebrow light>{eyebrow}</Eyebrow>

            <h1 className='mt-1 max-w-[11ch] font-display text-[clamp(42px,9vw,88px)] font-semibold leading-[0.94] tracking-[-0.05em]'>
              {title}
            </h1>

            <p className='mt-5 max-w-[40ch] text-[15px] leading-relaxed text-ivory/85 sm:mt-6 sm:text-lg'>
              {intro}
            </p>

            <div className='mt-8 flex flex-wrap items-center gap-x-7 gap-y-4 sm:mt-10'>
              {apply('light')}
              <a
                href='#how-it-works'
                className='border-b border-ivory/55 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors hover:border-clay hover:text-clay'
              >
                How it works
              </a>
            </div>
          </Container>
        </section>

        {/* 2. Quick points */}
        {quickPoints?.length > 0 && (
          <section className='border-b border-line bg-ivory'>
            <Container className='py-6 sm:py-8'>
              <ul className='grid gap-4 sm:grid-cols-3 sm:gap-0'>
                {quickPoints.map((point, index) => {
                  const label = typeof point === 'string' ? point : point.text
                  const Icon = typeof point === 'string' ? FiCheck : point.icon || FiCheck
                  return (
                    <li
                      key={label}
                      className={`flex items-center gap-3.5 sm:px-5 lg:px-6 ${
                        index > 0 ? 'sm:border-l sm:border-line' : 'sm:pl-0'
                      } ${index === quickPoints.length - 1 ? 'sm:pr-0' : ''}`}
                    >
                      <span className='grid size-10 shrink-0 place-items-center bg-clay text-ivory sm:size-11'>
                        <Icon
                          aria-hidden='true'
                          width={18}
                          height={18}
                          strokeWidth={1.6}
                          className='size-[18px] sm:size-5'
                        />
                      </span>
                      <span className='text-sm font-medium leading-snug text-ink'>
                        {label}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </Container>
          </section>
        )}

        {/* 3. Needs + CTA */}
        <section className='border-b border-line'>
          <Container className='py-12 sm:py-16 lg:py-20'>
            <div className='grid overflow-hidden border border-line lg:grid-cols-2'>
              <div className='bg-white p-6 sm:p-9 lg:p-11'>
                <Eyebrow>Before you apply</Eyebrow>
                <h2 className='font-display text-[clamp(28px,3.8vw,44px)] font-semibold leading-[1.05] tracking-[-0.045em]'>
                  {needsTitle}
                </h2>
                <ul className='mt-8'>
                  {needs.map(need => {
                    const label = typeof need === 'string' ? need : need.text
                    const Icon = typeof need === 'string' ? FiCheck : need.icon || FiCheck
                    return (
                      <li
                        key={label}
                        className='flex items-start gap-3.5 border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0 sm:items-center sm:gap-4 sm:py-5'
                      >
                        <span className='grid size-9 shrink-0 place-items-center bg-ivory text-clay sm:size-10'>
                          <Icon
                            aria-hidden='true'
                            width={16}
                            height={16}
                            strokeWidth={1.6}
                            className='size-4 sm:size-[18px]'
                          />
                        </span>
                        <p className='pt-1 text-sm leading-6 text-ink sm:pt-0 sm:text-[15px]'>
                          {label}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div className='flex flex-col justify-between gap-10 bg-ink p-6 text-ivory sm:gap-12 sm:p-9 lg:p-11'>
                <div>
                  <Eyebrow light>Ready?</Eyebrow>
                  <h2 className='font-display text-[clamp(28px,3.8vw,44px)] font-semibold leading-[1.05] tracking-[-0.045em]'>
                    {ctaTitle}
                  </h2>
                  <p className='mt-4 max-w-[38ch] text-sm leading-7 text-ivory/75 sm:mt-5 sm:text-base'>
                    {ctaText}
                  </p>
                </div>
                <div>{apply('light')}</div>
              </div>
            </div>
          </Container>
        </section>

        {/* 4. Benefits */}
        <section className='border-b border-line bg-stone/25'>
          <Container className='py-12 sm:py-16 lg:py-20'>
            <SectionTitle eyebrow='Benefits' center>
              Why people <Accent>choose us.</Accent>
            </SectionTitle>
            <ul className='mt-10 grid gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3'>
              {benefits.map(benefit => (
                <li
                  key={benefit.title}
                  className='border border-line bg-white p-5 transition-colors hover:border-ink sm:p-7'
                >
                  <span className='grid size-11 place-items-center bg-ivory text-clay'>
                    <benefit.icon aria-hidden='true' className='size-5' />
                  </span>
                  <h3 className='mt-4 font-display text-lg font-semibold tracking-[-0.02em] sm:mt-5 sm:text-xl'>
                    {benefit.title}
                  </h3>
                  <p className='mt-2 text-sm leading-6 text-ink-soft'>{benefit.text}</p>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        {/* 5. Steps + form */}
        <section
          id='how-it-works'
          className='scroll-mt-24 border-b border-line bg-ivory'
        >
          <Container className='py-12 sm:py-16 lg:py-20'>
            <div
              className={`grid items-start gap-10 lg:gap-14 xl:gap-16 ${
                applyForm ? 'lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.2fr)]' : ''
              }`}
            >
              <div className='min-w-0'>
                <Eyebrow>How it works</Eyebrow>
                <h2 className='font-display text-[clamp(28px,3.8vw,48px)] font-semibold leading-[1.05] tracking-[-0.045em]'>
                  Simple, in <Accent>{steps.length} steps.</Accent>
                </h2>

                <ol className='relative mt-8 m-0 list-none p-0 sm:mt-10'>
                  {steps.map((step, index) => {
                    const isLast = index === steps.length - 1
                    const isApproval = /approv/i.test(step.title)
                    return (
                      <li
                        key={step.title}
                        className={`relative grid grid-cols-[auto_1fr] gap-x-4 sm:gap-x-5 ${
                          isLast ? 'pb-0' : 'pb-8 sm:pb-9'
                        }`}
                      >
                        <div className='relative flex flex-col items-center'>
                          <span
                            className={`relative z-10 grid size-10 shrink-0 place-items-center font-editorial text-xl italic leading-none sm:size-11 sm:text-2xl ${
                              isApproval
                                ? 'bg-clay text-ivory'
                                : 'border border-clay bg-white text-ink'
                            }`}
                          >
                            {index + 1}
                          </span>
                          {!isLast && (
                            <span
                              aria-hidden='true'
                              className='absolute top-10 bottom-0 w-px bg-clay/30 sm:top-11'
                            />
                          )}
                        </div>
                        <div className='min-w-0 pt-1 sm:pt-1.5'>
                          <h3 className='font-display text-base font-semibold tracking-[-0.02em] sm:text-lg'>
                            {step.title}
                          </h3>
                          <p className='mt-1.5 max-w-[38ch] text-sm leading-6 text-ink-soft'>
                            {step.text}
                          </p>
                          {isApproval && (
                            <p className='mt-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
                              Before you go live
                            </p>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </div>

              {applyForm && (
                <div id='apply' className='min-w-0 scroll-mt-28 lg:sticky lg:top-28'>
                  <Eyebrow>Application</Eyebrow>
                  <h2 className='font-display text-[clamp(26px,3.4vw,40px)] font-semibold leading-[1.05] tracking-[-0.045em]'>
                    {applyTitle}
                  </h2>
                  {applyIntro && (
                    <p className='mt-3 max-w-[42ch] text-sm leading-7 text-ink-soft'>
                      {applyIntro}
                    </p>
                  )}
                  <div className='mt-6 sm:mt-8'>{applyForm}</div>
                </div>
              )}
            </div>
          </Container>
        </section>

        {/* 6. FAQ */}
        <section className='border-b border-line bg-stone/30'>
          <Container className='py-12 sm:py-16 lg:py-20'>
            <div className='grid items-start gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.35fr)] lg:gap-14 xl:gap-16'>
              <header className='min-w-0 lg:sticky lg:top-28 lg:self-start'>
                <Eyebrow>Questions</Eyebrow>
                <h2 className='font-display text-[clamp(28px,3.8vw,48px)] font-semibold leading-[1.02] tracking-[-0.045em]'>
                  Good to <Accent>know.</Accent>
                </h2>
                <p className='mt-4 max-w-[36ch] text-sm leading-7 text-ink-soft sm:text-base'>
                  Straight answers before you apply. Open any question, or reach out if something
                  is still unclear.
                </p>
                <Link
                  to='/contact'
                  className='mt-7 inline-flex items-center gap-3 border-b border-ink pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors hover:border-clay hover:text-clay'
                >
                  Still unsure? Contact us
                  <span aria-hidden='true' className='text-clay'>
                    →
                  </span>
                </Link>

                {(faqImage || image) && (
                  <div className='editorial-image mt-8 hidden h-48 w-full max-w-sm overflow-hidden rounded-tr-[48px] bg-stone sm:mt-10 lg:block lg:h-56'>
                    <img
                      src={faqImage || image}
                      alt={faqImageAlt || imageAlt || ''}
                      loading='lazy'
                      decoding='async'
                      className='size-full object-cover'
                    />
                  </div>
                )}
              </header>

              <PartnerFaqList faqs={faqs} />
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default PartnerLanding
