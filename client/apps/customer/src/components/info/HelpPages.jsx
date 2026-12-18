import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  FiArrowRight,
  FiArrowUpRight,
  FiFileText,
  FiHelpCircle,
  FiLock,
  FiMessageCircle,
  FiRefreshCw,
  FiTruck
} from 'react-icons/fi'
import { TbRuler2 } from 'react-icons/tb'
import Container from '../common/Container.jsx'
import { Accent } from '../../layouts/InfoPage.jsx'

// The pages in the navbar's More menu, shown together as one group
const helpPages = [
  { label: 'Shipping', to: '/shipping', icon: FiTruck, text: 'Delivery charge and how orders arrive' },
  { label: 'Returns', to: '/returns', icon: FiRefreshCw, text: 'If something is not right' },
  { label: 'Size guide', to: '/size-guide', icon: TbRuler2, text: 'Charts and how to measure' },
  { label: 'Privacy', to: '/privacy', icon: FiLock, text: 'How we use your information' },
  { label: 'Terms', to: '/terms', icon: FiFileText, text: 'The rules for using ORLA' }
]

// Tab bar under the page header to move between the help pages
export const HelpNav = () => {
  const listRef = useRef(null)
  const { pathname } = useLocation()

  // On narrow screens the tabs scroll sideways: bring the current one into view
  useEffect(() => {
    const list = listRef.current
    const current = list?.querySelector('[aria-current="page"]')
    if (!list || !current) return
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2
  }, [pathname])

  return (
  <nav aria-label='Help pages' className='sticky top-[81px] z-30 border-b border-line bg-white/95 backdrop-blur max-[860px]:top-[65px]'>
    <Container>
      <ul ref={listRef} className='relative -mx-1 flex gap-1 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
        {helpPages.map(({ label, to, icon: Icon }) => (
          <li key={to} className='shrink-0'>
            <NavLink
              to={to}
              className={({ isActive }) =>
                `inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${
                  isActive ? 'bg-ink text-ivory' : 'text-ink-soft hover:bg-ivory hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon aria-hidden='true' className={`size-4 ${isActive ? 'text-ivory' : 'text-clay'}`} />
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </Container>
  </nav>
  )
}

// Ending for the help pages: the other pages, then a way to ask us
export const HelpFooter = ({ current }) => {
  const others = helpPages.filter(page => page.to !== current)

  return (
    <section aria-labelledby='help-more-heading' className='border-t border-line bg-white'>
      <Container className='grid gap-8 py-14 sm:py-16 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12'>
        <div className='min-w-0'>
          <h2 id='help-more-heading' className='font-display text-2xl font-semibold tracking-[-0.03em] sm:text-[28px]'>
            Related <Accent>pages.</Accent>
          </h2>
          <ul className='mt-6 grid gap-3 sm:grid-cols-2'>
            {others.map(({ label, to, icon: Icon, text }) => (
              <li key={to}>
                <Link
                  to={to}
                  className='group flex h-full items-center gap-4 rounded-xl border border-line bg-ivory/50 p-4 transition-colors hover:border-clay/50 hover:bg-clay/[0.04]'
                >
                  <span className='grid size-10 shrink-0 place-items-center rounded-full bg-white text-clay'>
                    <Icon aria-hidden='true' className='size-[18px]' />
                  </span>
                  <span className='min-w-0 flex-1'>
                    <span className='block text-sm font-semibold'>{label}</span>
                    <span className='block text-xs leading-5 text-ink-soft'>{text}</span>
                  </span>
                  <FiArrowUpRight
                    aria-hidden='true'
                    className='size-4 shrink-0 text-ink-soft transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-clay'
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className='flex flex-col justify-between rounded-2xl bg-ink p-6 text-ivory sm:p-7'>
          <div>
            <span className='grid size-11 place-items-center rounded-full bg-clay'>
              <FiMessageCircle aria-hidden='true' className='size-5' />
            </span>
            <p className='mt-5 font-display text-2xl font-semibold leading-tight tracking-[-0.03em]'>
              Still have <Accent>a question?</Accent>
            </p>
            <p className='mt-2 text-sm leading-relaxed text-ivory/70'>
              Our care team replies within one working day, Monday to Saturday.
            </p>
          </div>
          <div className='mt-6 flex flex-wrap gap-3'>
            <Link
              to='/contact'
              className='inline-flex min-h-11 items-center gap-2 rounded-full bg-ivory px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-clay hover:text-ivory'
            >
              Contact us
              <FiArrowRight aria-hidden='true' className='size-4' />
            </Link>
            <Link
              to='/faq'
              className='inline-flex min-h-11 items-center gap-2 rounded-full border border-ivory/30 px-5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:border-ivory hover:bg-ivory hover:text-ink'
            >
              <FiHelpCircle aria-hidden='true' className='size-4' />
              FAQs
            </Link>
          </div>
        </div>
      </Container>
    </section>
  )
}
