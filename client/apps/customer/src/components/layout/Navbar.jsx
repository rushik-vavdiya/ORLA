import { useCallback, useEffect, useRef, useState } from 'react'
import { dashboardFor } from '../../utils/roleDashboard.js'
import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import Container from '../common/Container.jsx'
import Avatar from '../common/Avatar.jsx'
import logo from '@shared/assets/images/logo.svg'
import SearchOverlay from './SearchOverlay.jsx'
import CartDrawer from '../cart/CartDrawer.jsx'
import WishlistDrawer from '../wishlist/WishlistDrawer.jsx'
import { useSiteBranding } from '@shared/providers/SiteBrandingContext.js'
import { logoutThunk } from '@shared/redux/thunks/auth.thunk.js'
import { getAllCategoriesThunk } from '@shared/redux/thunks/category.thunk.js'
import { resizedImage } from '@shared/utils/image.js'

const Icon = ({ name, className = 'h-5 w-5' }) => {
  const paths = {
    menu: <path d="M3 8h18M3 16h12" />,
    chevron: <path d="m9 6 6 6-6 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
    account: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c.8-3.8 3.9-6 7.5-6s6.7 2.2 7.5 6" /></>,
    logout: <><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="m10 16-4-4 4-4M6 12h10" /></>,
    heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z" />,
    bag: <><path d="M5 8h14l-1.2 12H6.2L5 8Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>,
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.4">{paths[name]}</svg>
}

const moreLinks = [
  ['Shipping', '/shipping'],
  ['Returns', '/returns'],
  ['Size guide', '/size-guide'],
  ['Privacy', '/privacy'],
  ['Terms', '/terms']
]

const Navbar = () => {
  const { logoUrl } = useSiteBranding()
  const brandLogo = logoUrl || logo
  const [moreOpen, setMoreOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [wishlistOpen, setWishlistOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [stuck, setStuck] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef(null)
  const [logoutError, setLogoutError] = useState('')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const wishlistCount = useSelector((state) => state.wishlist.items.length)
  const cartCount = useSelector((state) => state.cart.totalItems)
  const categories = useSelector((state) => state.category.categories)

  // Account popup: closes on an outside click, Escape, or when a menu item is chosen
  useEffect(() => {
    if (!accountOpen) return undefined
    const onDown = (event) => { if (!accountRef.current?.contains(event.target)) setAccountOpen(false) }
    const onKey = (event) => { if (event.key === 'Escape') setAccountOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown, { passive: true })
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [accountOpen])

  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const next = window.scrollY > 10
        setStuck(previous => (previous === next ? previous : next))
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    if (menuOpen && !categories.length) dispatch(getAllCategoriesThunk())
  }, [menuOpen, categories.length, dispatch])

  useEffect(() => {
    if (!menuOpen) return undefined
    const onKeyDown = (event) => { if (event.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  // Every role has a store profile; sellers, admins and delivery partners also get their dashboard
  const profilePath = '/profile'
  const dashboard = dashboardFor(user?.role)

  // Photo of the category behind a link such as "/collection/women"
  const categoryImage = (to) => {
    const category = categories.find((item) => `/collection/${item.path}` === to)
    return category?.mainImage || category?.bannerImage
  }

  const closeMenu = () => setMenuOpen(false)
  const closeSearch = useCallback(() => setSearchOpen(false), [])
  const closeWishlist = useCallback(() => setWishlistOpen(false), [])
  const closeCart = useCallback(() => setCartOpen(false), [])
  const handleLogout = async () => {
    if (logoutLoading) return

    setLogoutError('')
    setLogoutLoading(true)

    try {
      await dispatch(logoutThunk()).unwrap()
      setMenuOpen(false)
      setWishlistOpen(false)
      setCartOpen(false)
    } catch (error) {
      setLogoutError(
        typeof error === 'string' ? error : 'Unable to log out. Please try again.'
      )
    } finally {
      setLogoutLoading(false)
    }
  }

  const openWishlist = () => {
    if (!user) {
      navigate('/login')
      return
    }

    setMenuOpen(false)
    setWishlistOpen(true)
  }
  const openCart = () => {
    setMenuOpen(false)
    setCartOpen(true)
  }

  const primaryLinks = [
    ['Women', '/collection/women'],
    ['Men', '/collection/men'],
    ['Shop all', '/collection'],
    ['About', '/about'],
    ['FAQ', '/faq'],
    ['Contact', '/contact']
  ]

  return (
    <>
      <header className={`sticky top-0 z-[90] border-b border-[var(--line)] transition-colors duration-300 ${stuck ? 'bg-ivory/[.98]' : 'bg-[var(--ivory)]'}`}>
        <Container className="grid h-20 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-6 font-[Inter,system-ui,sans-serif] max-[860px]:h-16 max-[560px]:gap-1 max-[600px]:grid-cols-[88px_minmax(0,1fr)_88px]">
          <div className="hidden items-center max-[1100px]:flex">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen} className="inline-flex h-11 w-11 items-center justify-center"><Icon name="menu" /></button>
            <button type="button" onClick={() => setSearchOpen((open) => !open)} aria-label={searchOpen ? 'Close search' : 'Search'} aria-expanded={searchOpen} className="hidden h-11 w-11 items-center justify-center max-[600px]:inline-flex"><Icon name="search" /></button>
          </div>

          <nav aria-label="Primary navigation" className="flex min-w-0 items-center gap-[clamp(12px,1.5vw,26px)] max-[1100px]:hidden">
            <ul className="flex min-w-0 items-center gap-[clamp(12px,1.5vw,26px)] overflow-x-auto whitespace-nowrap font-[Inter,system-ui,sans-serif] text-[13px] font-medium tracking-[.01em] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {primaryLinks.map(([label, to]) => (
                <li key={label}>
                  <Link
                    to={to}
                    className="relative block py-7 after:absolute after:bottom-[22px] after:left-0 after:right-full after:h-px after:bg-[var(--ink)] after:transition-all after:duration-300 hover:after:right-0"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>

            <div
              className="relative shrink-0 text-[13px] font-medium tracking-[.01em]"
              onMouseEnter={() => setMoreOpen(true)}
              onMouseLeave={() => setMoreOpen(false)}
              onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setMoreOpen(false) }}
              onKeyDown={(event) => { if (event.key === 'Escape') setMoreOpen(false) }}
            >
              <button
                type="button"
                // detail is 0 for keyboard presses, which toggle; a mouse click keeps the hovered menu open
                onClick={(event) => { const fromKeyboard = event.detail === 0; setMoreOpen((open) => (fromKeyboard ? !open : true)) }}
                aria-expanded={moreOpen}
                aria-controls="more-menu"
                className="flex items-center gap-1.5 py-7 transition-colors hover:text-[var(--clay)]"
              >
                More
                <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-3.5 w-3.5 transition-transform duration-200 ${moreOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              <ul id="more-menu" className={`absolute left-0 top-full z-[101] w-48 border border-[var(--line)] bg-[var(--ivory)] p-2 shadow-lg transition-all duration-200 ${moreOpen ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0'}`}>
                {moreLinks.map(([label, to]) => (
                  <li key={label}>
                    <NavLink
                      to={to}
                      onClick={(event) => { event.currentTarget.blur(); setMoreOpen(false) }}
                      className={({ isActive }) => `block px-3 py-2.5 transition-colors hover:bg-[var(--stone)] ${isActive ? 'text-[var(--clay)]' : ''}`}
                    >
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <Link to="/" aria-label="ORLA home" className="flex min-w-0 items-center justify-center"><img src={brandLogo} alt="ORLA" width={180} height={46} className="h-auto w-[180px] max-w-full max-[600px]:w-[152px]" /></Link>

          <div className="flex items-center justify-end gap-1">
            <button type="button" onClick={() => setSearchOpen((open) => !open)} aria-label={searchOpen ? 'Close search' : 'Search'} aria-expanded={searchOpen} className="max-[600px]:hidden inline-flex items-center gap-2 p-2.5 font-[Inter,system-ui,sans-serif] text-[13px] font-medium tracking-normal transition-colors hover:text-[var(--clay)]"><Icon name="search" /><span className="max-[1100px]:hidden">Search</span></button>
            {user ? (
              <>
                <div ref={accountRef} className="group relative max-[600px]:hidden">
                  <button type="button" onClick={() => setAccountOpen((open) => !open)} aria-label="Account menu" aria-expanded={accountOpen} aria-haspopup="menu" className="inline-flex items-center gap-2 p-2.5 font-[Inter,system-ui,sans-serif] text-[13px] font-medium tracking-normal transition-colors hover:text-[var(--clay)]">
                    <Icon name="account" />
                    <span className="max-[1100px]:hidden">Profile</span>
                  </button>
                  <div role="menu" className={`absolute right-0 top-full z-[101] w-48 border border-[var(--line)] bg-[var(--ivory)] p-2 text-[13px] shadow-lg transition-all duration-200 ${accountOpen ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100'}`}>
                    <Link
                      to={profilePath}
                      onClick={() => setAccountOpen(false)}
                      className="block px-3 py-2.5 transition-colors hover:bg-[var(--stone)]"
                    >
                      My profile
                    </Link>
                    {dashboard && (
                      <a
                        href={dashboard.to}
                        className="block px-3 py-2.5 transition-colors hover:bg-[var(--stone)]"
                      >
                        {dashboard.label}
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={logoutLoading}
                      className="flex w-full items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-[var(--stone)] disabled:cursor-wait disabled:opacity-60"
                    >
                      <Icon name="logout" className="h-4 w-4" />
                      <span>{logoutLoading ? 'Signing out…' : 'Logout'}</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <Link to="/login" aria-label="Account" className="inline-flex items-center gap-2 p-2.5 font-[Inter,system-ui,sans-serif] text-[13px] font-medium tracking-normal transition-colors hover:text-[var(--clay)] max-[600px]:hidden"><Icon name="account" /><span className="max-[1100px]:hidden">Account</span></Link>
            )}
            <button type="button" onClick={openWishlist} aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} saved` : ''}`} aria-expanded={wishlistOpen} aria-controls="wishlist-drawer" className="relative inline-flex items-center gap-2 p-2.5 font-[Inter,system-ui,sans-serif] text-[13px] font-medium tracking-normal transition-colors hover:text-[var(--clay)]"><Icon name="heart" /><span className="max-[1100px]:hidden">Wishlist</span><span className={`absolute right-0 top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--clay)] px-1 text-[10px] text-white transition-transform ${wishlistCount ? 'scale-100' : 'scale-0'}`}>{wishlistCount > 99 ? '99+' : wishlistCount}</span></button>
            <button type="button" onClick={openCart} aria-label={`Open cart${cartCount ? `, ${cartCount} items` : ''}`} aria-expanded={cartOpen} aria-controls="cart-drawer" className="relative inline-flex items-center gap-2 p-2.5 font-[Inter,system-ui,sans-serif] text-[13px] font-medium tracking-normal transition-colors hover:text-[var(--clay)]"><Icon name="bag" /><span className="max-[1100px]:hidden">Cart</span><span className={`absolute right-0 top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--clay)] px-1 text-[10px] text-white transition-transform ${cartCount ? 'scale-100' : 'scale-0'}`}>{cartCount > 99 ? '99+' : cartCount}</span></button>
          </div>
        </Container>

        {logoutError && !menuOpen && (
          <p
            role="alert"
            className="border-t border-[var(--line)] bg-[var(--ivory)] px-5 py-2 text-center text-xs text-[var(--clay)]"
          >
            {logoutError}
          </p>
        )}

        <SearchOverlay open={searchOpen} onClose={closeSearch} />
      </header>

      {menuOpen && <div className="fixed inset-0 z-[110] bg-[rgba(var(--ink-rgb),.45)]" onClick={closeMenu} aria-hidden="true" />}
      <aside aria-label="Mobile menu" aria-hidden={!menuOpen} inert={!menuOpen} className={`fixed bottom-0 left-0 top-0 z-[120] flex w-[min(440px,92vw)] flex-col bg-[var(--ivory)] transition-transform duration-500 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="border-b border-[var(--line)] bg-[var(--white)] px-6 pb-5 pt-4 font-[Inter,system-ui,sans-serif]">
          <div className="flex items-center justify-between">
            <Link to="/" onClick={closeMenu}><img loading='lazy' src={brandLogo} alt="ORLA" width={140} height={35} className="w-[140px]" /></Link>
            <button type="button" onClick={closeMenu} aria-label="Close menu" className="grid size-10 place-items-center rounded-full border border-[var(--line)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--ivory)]"><Icon name="close" className="size-4" /></button>
          </div>

          {/* Account (moved here from the top bar on phones) */}
          <Link
            to={user ? profilePath : '/login'}
            onClick={closeMenu}
            className="group mt-4 flex items-center gap-3 bg-[var(--ink)] p-3 text-[var(--ivory)]"
          >
            {user ? (
              <Avatar src={user.avatar} name={user.name} className="size-11 shrink-0 text-sm !bg-[var(--clay)] !text-white" />
            ) : (
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--clay)] text-white"><Icon name="account" /></span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">
                {user ? `Hello, ${user.name?.split(' ')[0] || 'there'}` : 'Welcome to ORLA'}
              </span>
              <span className="mt-0.5 block text-xs opacity-70">
                {user ? 'View my profile' : 'Sign in or create account'}
              </span>
            </span>
            <span aria-hidden="true" className="pr-1 transition-transform group-hover:translate-x-1">→</span>
          </Link>

        </div>

        <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-6 py-5 font-[Inter,system-ui,sans-serif]">
          {/* Women and Men as two large cards */}
          <div className="grid grid-cols-2 gap-3">
            {primaryLinks.slice(0, 2).map(([label, to]) => (
              <NavLink
                key={label}
                to={to}
                onClick={closeMenu}
                className={({ isActive }) => `relative isolate flex h-40 items-end justify-between overflow-hidden bg-[var(--ink)] p-3 text-white ${isActive ? 'outline-2 outline-offset-2 outline-[var(--clay)]' : ''}`}
              >
                {categoryImage(to) && (
                  <img src={resizedImage(categoryImage(to), 480)} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover" />
                )}
                <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(var(--ink-rgb),0)_40%,rgba(var(--ink-rgb),.75))]" />
                <span className="text-xl font-semibold tracking-[-.02em]">{label}</span>
                <span aria-hidden="true" className="grid size-8 place-items-center rounded-full border border-white/70">→</span>
              </NavLink>
            ))}
          </div>

          {/* The other pages as a compact list */}
          <ul className="mt-3 divide-y divide-[var(--line)] border border-[var(--line)] bg-[var(--white)]">
            {primaryLinks.slice(2).map(([label, to]) => (
              <li key={label}>
                <NavLink
                  to={to}
                  end
                  onClick={closeMenu}
                  className={({ isActive }) => `flex min-h-12 items-center justify-between px-4 text-[15px] font-medium transition-colors hover:bg-[var(--stone)] ${isActive ? 'text-[var(--clay)]' : ''}`}
                >
                  {label}
                  <Icon name="chevron" className="size-4 text-black/35" />
                </NavLink>
              </li>
            ))}
          </ul>

          <p className="pb-3 pt-6 text-[11px] font-semibold uppercase tracking-[.16em] text-[var(--clay)]">Help &amp; info</p>
          <div className="flex flex-wrap gap-2">
            {moreLinks.map(([label, to]) => (
              <NavLink
                key={label}
                to={to}
                onClick={closeMenu}
                className={({ isActive }) => `rounded-full border px-4 py-2 text-[13px] font-medium transition-colors hover:border-[var(--ink)] ${isActive ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)]' : 'border-[var(--line)] bg-[var(--white)]'}`}
              >
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
        {logoutError && menuOpen && (
          <p role="alert" className="px-6 py-2 text-xs text-[var(--clay)]">
            {logoutError}
          </p>
        )}
        <div className="flex gap-6 border-t border-[var(--line)] px-6 py-5 text-[11px] uppercase tracking-[.12em]">
          {dashboard ? (
            <a href={dashboard.to} onClick={closeMenu}>{dashboard.label}</a>
          ) : (
            <Link to="/seller" onClick={closeMenu}>Vendor dashboard</Link>
          )}
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              disabled={logoutLoading}
              className="ml-auto uppercase disabled:opacity-60"
            >
              {logoutLoading ? 'Signing out…' : 'Logout'}
            </button>
          )}
        </div>
      </aside>
      <WishlistDrawer open={wishlistOpen} onClose={closeWishlist} />
      <CartDrawer open={cartOpen} onClose={closeCart} />
    </>
  )
}

export default Navbar






