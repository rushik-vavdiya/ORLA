import { Link, useNavigate } from 'react-router-dom'
import { FiArrowLeft, FiClock, FiCompass } from 'react-icons/fi'

// A friendly placeholder for a page that is not built yet (or does not exist).
// Used by both the admin and the seller panel.
const ComingSoonPanel = ({ icon, title, description, homePath, homeLabel, notFound = false }) => {
  const navigate = useNavigate()
  const Icon = notFound ? FiCompass : icon || FiClock

  return (
    <section className='relative grid min-h-[62vh] place-items-center overflow-hidden border border-line bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(var(--ink-rgb),0.04),0_8px_24px_-16px_rgba(var(--ink-rgb),0.12)]'>
      {/* Soft dotted background that fades out towards the edges */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 [background-image:radial-gradient(rgba(var(--ink-rgb),0.1)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_72%)]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute left-1/2 top-1/2 size-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-clay/10 blur-3xl'
      />

      <div className='relative max-w-md'>
        <div className='dash-rise relative mx-auto grid size-24 place-items-center'>
          <span aria-hidden='true' className='soon-ping absolute inset-0 rounded-full border border-clay/40' />
          <span
            aria-hidden='true'
            className='soon-ping absolute inset-0 rounded-full border border-clay/40'
            style={{ '--delay': '1400ms' }}
          />
          <span className='soon-float grid size-20 place-items-center rounded-full border border-clay/20 bg-ivory text-clay shadow-[0_10px_30px_-12px_rgba(var(--clay-rgb),0.45)]'>
            <Icon aria-hidden='true' className='size-8' />
          </span>
        </div>

        <p
          className='dash-rise mt-8 inline-flex items-center gap-2 rounded-full border border-clay/25 bg-clay/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-clay'
          style={{ '--delay': '90ms' }}
        >
          <span aria-hidden='true' className='size-1.5 rounded-full bg-clay' />
          {notFound ? 'Page not found' : 'Coming soon'}
        </p>

        <h2
          className='dash-rise mt-4 font-display text-3xl font-semibold tracking-[-0.03em]'
          style={{ '--delay': '160ms' }}
        >
          {title}
        </h2>

        <p className='dash-rise mt-3 text-sm leading-relaxed text-ink-soft' style={{ '--delay': '230ms' }}>
          {description}
        </p>

        <div className='dash-rise mt-8 flex flex-wrap items-center justify-center gap-3' style={{ '--delay': '300ms' }}>
          <Link
            to={homePath}
            className='inline-flex h-11 items-center bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'
          >
            {homeLabel}
          </Link>
          <button
            type='button'
            onClick={() => navigate(-1)}
            className='inline-flex h-11 items-center gap-2 border border-line px-5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink'
          >
            <FiArrowLeft aria-hidden='true' className='size-4' />
            Go back
          </button>
        </div>
      </div>
    </section>
  )
}

export default ComingSoonPanel
