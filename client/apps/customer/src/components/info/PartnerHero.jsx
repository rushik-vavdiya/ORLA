import { Link } from 'react-router-dom'
import Container from '../common/Container.jsx'

// Dark rounded banner card for the partner pages (Sell / Deliver), same style as PageHero,
// with an optional "at a glance" list on the right.
const PartnerHero = ({ crumb, eyebrow, title, intro, actions, glance }) => (
  <section className='relative isolate overflow-hidden bg-[#1c1a17] text-ivory'>
        <div aria-hidden='true' className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_100%_0%,rgba(var(--clay-rgb),.42)_0%,rgba(var(--clay-rgb),.14)_38%,transparent_70%)]' />
        <div aria-hidden='true' className='pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(115deg,#141210_0%,transparent_60%)]' />
    <Container>
      <div className='py-12 sm:py-16 lg:py-20'>

        <div className={`grid items-end gap-10 ${glance?.length ? 'lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16' : ''}`}>
          <div className='min-w-0'>
            <nav aria-label='Breadcrumb' className='mb-8 flex items-center text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/60'>
              <Link to='/' className='transition-colors hover:text-ivory'>Home</Link>
              <span aria-hidden='true' className='mx-3 text-clay'>/</span>
              <span className='text-ivory'>{crumb}</span>
            </nav>
            <p className='mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory/75'>
              <span aria-hidden='true' className='h-px w-10 bg-clay' />
              {eyebrow}
            </p>
            <h1 className='max-w-[12ch] font-display text-[clamp(42px,7vw,96px)] font-semibold leading-[0.96] tracking-[-0.05em] [&_em]:font-editorial [&_em]:font-normal [&_em]:text-clay'>
              {title}
            </h1>
            <p className='mt-5 max-w-[42ch] text-[15px] leading-relaxed text-ivory/75 sm:text-lg'>{intro}</p>
            <div className='mt-8 flex flex-wrap items-center gap-x-7 gap-y-4'>
              {actions}
              <a href='#how-it-works' className='border-b border-ivory/50 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors hover:border-clay hover:text-clay'>
                How it works
              </a>
            </div>
          </div>

          {glance?.length > 0 && (
            <aside aria-label='At a glance' className='rounded-2xl border border-white/15 bg-white/[0.04] p-6 backdrop-blur-sm sm:p-7'>
              <p className='text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/60'>At a glance</p>
              <ul className='mt-5 grid gap-4'>
                {glance.map(({ icon: Icon, text }) => (
                  <li key={text} className='flex items-center gap-3.5'>
                    {Icon && (
                      <span className='grid size-10 shrink-0 place-items-center rounded-full bg-clay text-ivory'>
                        <Icon aria-hidden='true' className='size-[18px]' strokeWidth={1.7} />
                      </span>
                    )}
                    <span className='text-sm font-medium leading-snug'>{text}</span>
                  </li>
                ))}
              </ul>
              <p className='mt-6 border-t border-white/10 pt-5 text-xs leading-relaxed text-ivory/60'>
                Four short application steps. Our team reviews every label before its store opens.
              </p>
            </aside>
          )}
        </div>
      </div>
    </Container>
  </section>
)

export default PartnerHero
