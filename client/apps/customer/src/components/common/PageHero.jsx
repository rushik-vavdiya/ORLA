import { Link } from 'react-router-dom'
import Container from './Container.jsx'

// Dark rounded banner card (same style as the admin "Site settings" header):
// eyebrow, big title with an italic accent, short intro, warm glow in the corner. No photograph.
// `image`, `imageAlt` and `position` are accepted but ignored so old callers keep working.
const PageHero = ({ eyebrow, title, intro, crumb, children }) => (
  <header className='relative isolate overflow-hidden bg-[#1c1a17] text-ivory'>
        <div aria-hidden='true' className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_100%_0%,rgba(var(--clay-rgb),.42)_0%,rgba(var(--clay-rgb),.14)_38%,transparent_70%)]' />
        <div aria-hidden='true' className='pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(115deg,#141210_0%,transparent_60%)]' />
    <Container>
      <div className='py-12 sm:py-16 lg:py-20'>

        <nav aria-label='Breadcrumb' className='mb-8 flex items-center text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/60'>
          <Link to='/' className='transition-colors hover:text-ivory'>Home</Link>
          <span aria-hidden='true' className='mx-3 text-clay'>/</span>
          <span className='text-ivory'>{crumb}</span>
        </nav>
        <p className='mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory/75'>
          <span aria-hidden='true' className='h-px w-10 bg-clay' />
          {eyebrow}
        </p>
        <h1 className='max-w-[16ch] font-display text-[clamp(40px,6.5vw,88px)] font-semibold leading-[0.98] tracking-[-0.05em] [&_em]:font-editorial [&_em]:font-normal [&_em]:text-clay'>
          {title}
        </h1>
        {intro && <p className='mt-5 max-w-[52ch] text-[15px] leading-relaxed text-ivory/75 sm:text-lg'>{intro}</p>}
        {children}
      </div>
    </Container>
  </header>
)

export default PageHero
