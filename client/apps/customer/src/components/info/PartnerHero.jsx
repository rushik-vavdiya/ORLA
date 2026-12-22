import { Link } from 'react-router-dom'
import Container from '../common/Container.jsx'
import { Eyebrow } from '../../layouts/InfoPage.jsx'

// Image-free hero for the partner pages (Sell / Deliver): ruled paper, soft brand glow,
// big title on the left and an optional "at a glance" panel on the right.
const PartnerHero = ({ crumb, eyebrow, title, intro, actions, glance }) => (
  <section className='relative isolate overflow-hidden border-b border-line bg-ivory text-ink'>
    <div
      aria-hidden='true'
      className='absolute inset-0 -z-10 opacity-60 [background-image:linear-gradient(to_right,rgba(var(--ink-rgb),.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(var(--ink-rgb),.07)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:linear-gradient(to_bottom,#000,transparent_95%)]'
    />
    <div aria-hidden='true' className='absolute -right-24 -top-32 -z-10 size-[420px] rounded-full bg-clay/25 blur-3xl sm:size-[560px]' />
    <div aria-hidden='true' className='absolute -bottom-40 left-1/4 -z-10 size-[320px] rounded-full bg-clay-light/30 blur-3xl' />

    <Container className='grid min-h-[480px] items-end gap-10 pb-12 pt-16 sm:pb-16 lg:min-h-[560px] lg:gap-16 lg:pb-20 lg:[&:has(aside)]:grid-cols-[minmax(0,1fr)_400px]'>
      <div className='min-w-0'>
        <nav aria-label='Breadcrumb' className='mb-10 flex items-center text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-soft'>
          <Link to='/' className='transition-colors hover:text-ink'>Home</Link>
          <span aria-hidden='true' className='mx-3 text-clay'>/</span>
          <span className='text-ink'>{crumb}</span>
        </nav>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className='max-w-[12ch] font-display text-[clamp(46px,8.5vw,112px)] font-semibold leading-[0.93] tracking-[-0.05em] [&_em]:font-editorial [&_em]:font-normal [&_em]:text-clay'>
          {title}
        </h1>
        <p className='mt-6 max-w-[42ch] text-base leading-relaxed text-ink-soft sm:text-lg'>{intro}</p>
        <div className='mt-9 flex flex-wrap items-center gap-x-7 gap-y-4'>
          {actions}
          <a href='#how-it-works' className='border-b border-ink/50 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink transition-colors hover:border-clay hover:text-clay'>
            How it works
          </a>
        </div>
      </div>

      {glance?.length > 0 && (
        <aside aria-label='At a glance' className='bg-ink p-6 text-ivory shadow-[10px_10px_0_0_var(--clay)] sm:p-8'>
          <p className='text-[11px] font-semibold uppercase tracking-[0.18em] text-clay-light'>At a glance</p>
          <ul className='mt-6 grid gap-5'>
            {glance.map(({ icon: Icon, text }, i) => (
              <li key={text} className='flex items-center gap-4 border-b border-white/10 pb-5 last:border-b-0 last:pb-0'>
                <span className='font-mono text-xs text-ivory/50'>{String(i + 1).padStart(2, '0')}</span>
                {Icon && <Icon aria-hidden='true' className='size-5 shrink-0 text-clay-light' strokeWidth={1.7} />}
                <span className='text-sm font-medium leading-snug'>{text}</span>
              </li>
            ))}
          </ul>
          <p className='mt-6 text-xs leading-relaxed text-ivory/60'>Four short application steps. Our team reviews every label before its store opens.</p>
        </aside>
      )}
    </Container>
  </section>
)

export default PartnerHero
