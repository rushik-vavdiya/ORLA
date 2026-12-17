import { Link } from 'react-router-dom'
import Container from './Container.jsx'
import { siteImages } from '@shared/assets/cloudImages.js'

const sharedPageBanner = siteImages['orla-common-pages-banner']

// Cinematic page header: full-bleed photograph, breadcrumb, large title.
const PageHero = ({
  eyebrow,
  title,
  intro,
  image = sharedPageBanner,
  imageAlt = 'Man and woman in contemporary fashion in a sunlit studio',
  position = 'center top',
  crumb,
  children
}) => (
  <header
    className='relative isolate min-h-[430px] overflow-hidden bg-ink text-ivory sm:min-h-[480px]'
  >
    <img
      src={image}
      alt={imageAlt}
      style={{ '--page-hero-position': position }}
      className='page-hero-image absolute inset-0 -z-20 size-full object-cover'
    />
    <div className='absolute inset-0 -z-10 bg-gradient-to-r from-ink/60 via-ink/25 to-transparent' />
    <div className='absolute inset-0 -z-10 bg-gradient-to-t from-ink/45 via-transparent to-ink/10' />

    <Container className='flex min-h-[430px] flex-col justify-end pb-12 pt-24 sm:min-h-[480px] sm:pb-16'>
      <nav aria-label='Breadcrumb' className='mb-8 text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory/70'>
        <Link to='/' className='transition-colors hover:text-ivory'>Home</Link>
        <span aria-hidden='true' className='mx-3 text-clay'>/</span>
        <span className='text-ivory'>{crumb}</span>
      </nav>
      <p className='mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory/80'>
        <span className='h-px w-10 bg-clay' />
        {eyebrow}
      </p>
      <h1 className='max-w-[14ch] font-display text-[clamp(44px,7.5vw,104px)] font-semibold leading-[0.95] tracking-[-0.055em]'>
        {title}
      </h1>
      {intro && <p className='mt-6 max-w-[52ch] text-base leading-relaxed text-ivory/80 sm:text-lg'>{intro}</p>}
      {children}
    </Container>
  </header>
)

export default PageHero
