import { Link } from 'react-router-dom'
import Container from '../common/Container.jsx'
import logo from '@shared/assets/images/logo.svg'
import { siteImages } from '@shared/assets/cloudImages.js'
import { useSiteBranding } from '@shared/providers/SiteBrandingContext.js'

const desktopImage = siteImages['auth-editorial-desktop']
const mobileImage = siteImages['auth-editorial-mobile']

const AuthLayout = ({ children, page }) => {
  const { logoUrl } = useSiteBranding()
  const brandLogo = logoUrl || logo

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ivory)] font-[Inter,system-ui,sans-serif] text-[var(--ink)] antialiased">
    <div className="bg-[var(--ink)] text-[var(--ivory)]">
      <Container className="grid min-h-[42px] grid-cols-[1fr_auto_1fr] items-center gap-6 text-[11px] tracking-[.08em] max-[800px]:grid-cols-1">
        <span className="opacity-70 max-[800px]:hidden">Independent labels</span>
        <p className="text-center font-medium uppercase tracking-[.14em]">One cart. Many labels.</p>
        <Link to="/" className="justify-self-end text-[10px] uppercase tracking-[.1em] transition-colors hover:text-[var(--stone)] max-[800px]:hidden">Shop the edit&nbsp;↗</Link>
      </Container>
    </div>

    <header className="border-b border-[var(--line)] bg-[var(--ivory)]">
      <Container className="grid min-h-[76px] grid-cols-[1fr_auto_1fr] items-center gap-5 max-[640px]:min-h-16 max-[640px]:gap-2">
        <Link to="/" className="text-[11px] font-medium uppercase tracking-[.1em] transition-colors hover:text-[var(--clay)] max-[640px]:text-lg" aria-label="Back to ORLA home"><span className="max-[640px]:hidden">← &nbsp;Back to ORLA</span><span className="hidden max-[640px]:inline">←</span></Link>
        <Link to="/" aria-label="ORLA home" className="justify-self-center"><img src={brandLogo} alt="ORLA" className="w-[140px] max-[640px]:w-[112px]" /></Link>
        <Link to="/" className="justify-self-end text-[11px] font-medium uppercase tracking-[.1em] transition-colors hover:text-[var(--clay)] max-[640px]:text-right max-[640px]:text-[9px]">Explore the collection&nbsp;↗</Link>
      </Container>
    </header>

    <Container as="main" size="narrow" gutter={false} className="my-[clamp(36px,6vw,78px)] grid min-h-[610px] grid-cols-[minmax(0,1fr)_minmax(380px,.88fr)] border border-[var(--line)] bg-[var(--white)] px-0 max-[800px]:my-8 max-[800px]:min-h-[560px] max-[800px]:grid-cols-[minmax(0,.85fr)_minmax(340px,1fr)] max-[800px]:w-[calc(100%-40px)] max-[640px]:my-0 max-[640px]:block max-[640px]:w-full max-[640px]:border-0 max-[640px]:bg-[var(--ivory)]">
      <section aria-label="The ORLA point of view" className="relative min-h-[610px] overflow-hidden bg-[var(--stone)] text-[var(--ivory)] max-[800px]:min-h-[560px] max-[640px]:h-[220px] max-[640px]:min-h-0">
        <picture>
          <source media="(max-width: 640px)" srcSet={mobileImage} />
          <img src={desktopImage} alt="Two models wearing considered winter looks in a sunlit limestone arcade" className="absolute inset-0 h-full w-full object-cover object-[center_42%] max-[640px]:object-[center_35%]" />
        </picture>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(var(--ink-rgb),.03)_30%,rgba(var(--ink-rgb),.68)_100%)] max-[640px]:bg-[linear-gradient(90deg,rgba(var(--ink-rgb),.62),rgba(var(--ink-rgb),.1))]" />
        <div className="absolute bottom-[84px] left-[clamp(24px,4vw,58px)] right-[clamp(24px,4vw,58px)] max-[640px]:bottom-[30px] max-[640px]:left-5 max-[640px]:right-5">
          <p className="mb-[18px] text-[11px] font-semibold uppercase tracking-[.16em] text-white/80 max-[640px]:mb-2 max-[640px]:text-[9px]">A considered wardrobe</p>
          <h1 className="font-[Inter_Tight,Inter,sans-serif] text-[clamp(40px,5vw,66px)] font-semibold leading-[.98] tracking-[-.04em] max-[640px]:text-[34px]">Independent labels,<br /><em className="font-[Instrument_Serif,Georgia,serif] font-normal italic tracking-[-.01em] text-[var(--ivory)]">chosen well.</em></h1>
          <p className="mt-[18px] max-w-[36ch] text-sm leading-relaxed text-white/85 max-[640px]:hidden">Discover pieces with a point of view, from labels worth knowing.</p>
        </div>
        <span className="absolute bottom-7 left-[clamp(24px,4vw,58px)] text-[10px] uppercase tracking-[.14em] text-white/80 max-[640px]:hidden">The winter edit · Women &amp; Men</span>
      </section>

      <section aria-label={page === 'register' ? 'Create your account' : 'Sign in to your account'} className="flex items-center justify-center p-[clamp(30px,5vw,68px)] max-[800px]:p-8 max-[640px]:px-[clamp(20px,4vw,56px)] max-[640px]:py-9">
        <div className="w-full max-w-[410px]">{children}</div>
      </section></Container>

   
    </div>
  )
}

export default AuthLayout


