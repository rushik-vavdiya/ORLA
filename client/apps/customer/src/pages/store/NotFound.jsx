import { Link } from 'react-router-dom'
import orlaLogo from '@shared/assets/images/logo.svg'
import { useSiteBranding } from '@shared/providers/SiteBrandingContext.js'

const NotFound = () => {
  const { logoUrl } = useSiteBranding()

  return (
    <main className='flex min-h-svh flex-col overflow-hidden bg-ivory text-ink'>
    <header className='border-b border-line'>
      <div className='mx-auto flex min-h-[72px] w-full max-w-[1700px] items-center justify-between px-[clamp(20px,4vw,56px)]'>
        <Link
          to='/'
          aria-label='ORLA home'
          className='inline-flex items-center'
        >
          <img loading='lazy' src={logoUrl || orlaLogo} alt='ORLA' className='h-8 w-auto' />
        </Link>
        <span className='hidden text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft sm:block'>
          Independent fashion marketplace
        </span>
      </div>
    </header>

    <section className='mx-auto grid w-full max-w-[1700px] flex-1 items-center gap-8 px-[clamp(20px,4vw,56px)] py-[clamp(28px,6vw,80px)] lg:grid-cols-[1fr_1.05fr] lg:gap-16'>
      <div className='max-w-[620px]'>
        <p className='mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-clay'>
          <span className='h-px w-8 bg-clay' />
          Error 404 · Page not found
        </p>
        <h1 className='font-display text-[clamp(44px,7vw,88px)] font-semibold leading-[0.94] tracking-[-0.05em]'>
          We can’t find
          <br />
          that <em className='font-editorial font-normal text-clay'>page.</em>
        </h1>
        <p className='mt-6 max-w-[44ch] text-[15px] leading-relaxed text-ink-soft sm:text-base'>
          It may have moved, or the link may be out of date. Let’s get you back
          to something worth discovering.
        </p>
        <div className='mt-8 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-8'>
          <Link
            to='/'
            className='group inline-flex min-h-14 w-full items-center justify-between gap-6 bg-ink px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ivory transition-colors hover:bg-clay focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-clay sm:w-auto sm:pl-6'
          >
            <span>Back to home</span>
            <span className='grid size-9 place-items-center rounded-full bg-ivory text-ink transition-transform duration-300 group-hover:-rotate-45'>
              <svg
                aria-hidden='true'
                viewBox='0 0 24 24'
                className='size-4'
                fill='none'
                stroke='currentColor'
                strokeWidth='1.6'
              >
                <path d='M5 12h14M13 6l6 6-6 6' />
              </svg>
            </span>
          </Link>
          <Link
            to='/#categories'
            className='text-[11px] font-semibold uppercase tracking-[0.12em] underline decoration-ink/40 underline-offset-4 transition-colors hover:text-clay hover:decoration-clay focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-clay'
          >
            Explore collections
          </Link>
        </div>
      </div>

      <div
        aria-hidden='true'
        className='relative flex min-h-[clamp(220px,32vh,380px)] items-center justify-center overflow-hidden border border-line bg-white lg:min-h-[clamp(340px,45vh,500px)]'
      >
        <div className='absolute inset-4 border border-ink/10 sm:inset-6' />
        <span className='absolute -right-12 -top-14 size-48 rounded-full border border-clay/20 sm:size-64' />
        <span className='absolute -bottom-20 -left-12 size-56 rounded-full border border-ink/10 sm:size-72' />
        <div className='relative flex items-center font-display text-[clamp(132px,25vw,360px)] font-semibold leading-[0.8] tracking-[-0.1em]'>
          <span>4</span>
          <em className='relative z-10 -mx-[0.04em] font-editorial font-normal text-clay'>
            0
          </em>
          <span>4</span>
        </div>
        <p className='absolute bottom-8 left-8 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft sm:bottom-10 sm:left-10'>
          ORLA · Nothing here
        </p>
      </div>
    </section>

    <footer className='border-t border-line'>
      <div className='mx-auto flex w-full max-w-[1700px] flex-col gap-2 px-[clamp(20px,4vw,56px)] py-5 text-[10px] uppercase tracking-[0.12em] text-ink-soft sm:flex-row sm:items-center sm:justify-between'>
        <span>Find your next favourite thing.</span>
        <Link
          to='/#new'
          className='w-fit font-semibold text-ink underline decoration-ink/40 underline-offset-4 transition-colors hover:text-clay hover:decoration-clay'
        >
          Shop new arrivals
        </Link>
      </div>
    </footer>
    </main>
  )
}

export default NotFound
