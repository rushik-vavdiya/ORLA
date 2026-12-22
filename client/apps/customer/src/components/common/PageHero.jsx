import { Link } from 'react-router-dom'
import Container from './Container.jsx'

// Typographic page banner: no photograph. Ruled paper, oversized title, a soft brand glow and a
// ghosted initial for depth. `image`, `imageAlt` and `position` are accepted but ignored so old callers keep working.
const PageHero = ({ eyebrow, title, intro, crumb, children }) => (
  <header className='relative isolate overflow-hidden border-b border-line bg-ivory text-ink'>
    {/* Fine grid, fading toward the bottom */}
    <div
      aria-hidden='true'
      className='absolute inset-0 -z-10 opacity-60 [background-image:linear-gradient(to_right,rgba(var(--ink-rgb),.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(var(--ink-rgb),.07)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:linear-gradient(to_bottom,#000,transparent_95%)]'
    />
    {/* Brand glow */}
    <div aria-hidden='true' className='absolute -right-24 -top-32 -z-10 size-[420px] rounded-full bg-clay/25 blur-3xl sm:size-[560px]' />
    <div aria-hidden='true' className='absolute -bottom-40 left-1/3 -z-10 size-[320px] rounded-full bg-clay-light/30 blur-3xl' />
    {/* Ghosted initial */}
    <span aria-hidden='true' className='pointer-events-none absolute -bottom-[0.22em] right-[3%] -z-10 select-none font-heading text-[clamp(14rem,34vw,32rem)] leading-none tracking-[-0.06em] text-transparent [-webkit-text-stroke:1.5px_rgba(var(--ink-rgb),.12)]'>
      {String(crumb || title || 'O').trim().charAt(0)}
    </span>

    <Container className='flex min-h-[340px] flex-col justify-end pb-12 pt-16 sm:min-h-[400px] sm:pb-16'>
      <nav aria-label='Breadcrumb' className='mb-10 flex items-center text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-soft'>
        <Link to='/' className='transition-colors hover:text-ink'>Home</Link>
        <span aria-hidden='true' className='mx-3 text-clay'>/</span>
        <span className='text-ink'>{crumb}</span>
      </nav>
      <p className='mb-5 inline-flex w-fit items-center gap-3 border border-ink/20 bg-white/60 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink backdrop-blur'>
        <span aria-hidden='true' className='size-1.5 rounded-full bg-clay' />
        {eyebrow}
      </p>
      <h1 className='max-w-[16ch] font-display text-[clamp(44px,7.5vw,108px)] font-semibold leading-[0.95] tracking-[-0.05em] [&_em]:font-editorial [&_em]:font-normal [&_em]:not-italic [&_em]:text-clay'>
        {title}
      </h1>
      {intro && <p className='mt-6 max-w-[52ch] text-base leading-relaxed text-ink-soft sm:text-lg'>{intro}</p>}
      {children}
    </Container>
  </header>
)

export default PageHero
