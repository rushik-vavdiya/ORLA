import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import Container from '../common/Container.jsx'
import logo from '@shared/assets/images/logo.svg'
import CartDrawer from '../cart/CartDrawer.jsx'
import WishlistDrawer from '../wishlist/WishlistDrawer.jsx'
import { logoutThunk } from '@shared/redux/thunks/auth.thunk.js'

const Icon = ({ name, className = 'h-5 w-5' }) => {
  const paths = {
    menu: <path d="M3 8h18M3 16h12" />,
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
  const [moreOpen, setMoreOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [wishlistOpen, setWishlistOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [stuck, setStuck] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const wishlistCount = useSelector((state) => state.wishlist.items.length)
  const cartCount = useSelector((state) => state.cart.totalItems)

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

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

  const closeMenu = () => setMenuOpen(false)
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
    if (!user) {
      navigate('/login')
      return
    }

    setMenuOpen(false)
    setCartOpen(true)
  }

  const submitSearch = (event) => {
    event.preventDefault()
    const query = search.trim()
    if (query) navigate(`/?search=${encodeURIComponent(query)}#new`)
    setSearchOpen(false)
  }

  const primaryLinks = [
    ['Women', '/collection?category=Women'],
    ['Men', '/collection?category=Men'],
    ['Shop all', '/collection'],
    ['About', '/about'],
    ['FAQ', '/faq'],
    ['Contact', '/contact']
  ]

  return (
    <>
      <header className={`sticky top-0 z-[90] border-b border-[var(--line)] transition-colors duration-300 ${stuck ? 'bg-[rgba(246,242,235,.98)]' : 'bg-[var(--ivory)]'}`}>
        <Container className="grid h-20 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-6 font-[Inter,system-ui,sans-serif] max-[860px]:h-16 max-[560px]:gap-1 max-[600px]:grid-cols-[88px_minmax(0,1fr)_88px]">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen} className="hidden h-11 w-11 items-center justify-center max-[1100px]:inline-flex"><Icon name="menu" /></button>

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

          <Link to="/" aria-label="ORLA home" className="flex min-w-0 items-center justify-center"><img src={logo} alt="ORLA" className="h-auto w-[180px] max-w-full max-[600px]:w-[152px]" /></Link>

          <div className="flex items-center justify-end gap-1">
            <button type="button" onClick={() => setSearchOpen((open) => !open)} aria-label={searchOpen ? 'Close search' : 'Search'} aria-expanded={searchOpen} className="max-[600px]:hidden inline-flex items-center gap-2 p-2.5 font-[Inter,system-ui,sans-serif] text-[13px] font-medium tracking-normal transition-colors hover:text-[var(--clay)]"><Icon name="search" /><span className="max-[1100px]:hidden">Search</span></button>
            {user ? (
              <>
                <div className="group relative max-[600px]:hidden">
                  <Link to="/profile" aria-label="My profile" className="inline-flex items-center gap-2 p-2.5 font-[Inter,system-ui,sans-serif] text-[13px] font-medium tracking-normal transition-colors hover:text-[var(--clay)]">
                    <Icon name="account" />
                    <span className="max-[1100px]:hidden">Profile</span>
                  </Link>
                  <div className="invisible absolute right-0 top-full z-[101] w-48 translate-y-2 border border-[var(--line)] bg-[var(--ivory)] p-2 text-[13px] opacity-0 shadow-lg transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                    <Link
                      to="/profile"
                      className="block px-3 py-2.5 transition-colors hover:bg-[var(--stone)]"
                    >
                      My profile
                    </Link>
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
              <Link to="/login" aria-label="Account" className="inline-flex items-center gap-2 p-2.5 font-[Inter,system-ui,sans-serif] text-[13px] font-medium tracking-normal transition-colors hover:text-[var(--clay)] max-[1100px]:hidden"><Icon name="account" /><span>Account</span></Link>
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

        {searchOpen && <div className="absolute left-0 right-0 top-full z-[100] border-b border-[var(--line)] bg-[var(--white)] shadow-lg">
          <Container className="py-7">
            <form onSubmit={submitSearch} role="search" className="flex items-center gap-5 border-b border-[var(--ink)]">
              <label htmlFor="site-search" className="sr-only">Search products</label>
              <input id="site-search" value={search} onChange={(event) => setSearch(event.target.value)} autoFocus type="search" placeholder="Search products, labels or categories." className="min-w-0 flex-1 bg-transparent py-3 font-[Inter_Tight,Inter,sans-serif] text-[clamp(24px,4vw,46px)] outline-none placeholder:text-black/30" />
              <button type="button" onClick={() => setSearchOpen(false)} className="text-xs uppercase tracking-widest">Close</button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm"><span className="mr-2 text-[var(--ink-soft)]">Popular searches</span>{['Coat', 'Blazer', 'Knit', 'Boot', 'Maison Vey'].map((term) => <button key={term} type="button" onClick={() => setSearch(term)} className="border border-[var(--line)] px-4 py-2 transition-colors hover:border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--ivory)]">{term}</button>)}</div>
          </Container>
        </div>}
      </header>

      {menuOpen && <div className="fixed inset-0 z-[110] bg-[rgba(23,22,20,.45)]" onClick={closeMenu} aria-hidden="true" />}
      <aside aria-label="Mobile menu" aria-hidden={!menuOpen} inert={!menuOpen} className={`fixed bottom-0 left-0 top-0 z-[120] flex w-[min(440px,92vw)] flex-col bg-[var(--ivory)] transition-transform duration-500 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between border-b border-[var(--line)] px-7 py-5"><Link to="/" onClick={closeMenu}><img loading='lazy' src={logo} alt="ORLA" className="w-[132px]" /></Link><button type="button" onClick={closeMenu} aria-label="Close menu" className="grid h-11 w-11 place-items-center"><Icon name="close" /></button></div>
        {/* Search (moved here from the top bar on phones) */}
        <form
          role="search"
          onSubmit={(event) => {
            submitSearch(event)
            closeMenu()
          }}
          className="mx-7 mt-5 flex items-center gap-3 border border-[var(--line)] bg-[var(--white)] px-4 focus-within:border-[var(--ink)]"
        >
          <Icon name="search" />
          <label htmlFor="menu-search" className="sr-only">Search products</label>
          <input
            id="menu-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products or labels"
            className="min-w-0 flex-1 bg-transparent py-3.5 font-[Inter,system-ui,sans-serif] text-[15px] outline-none placeholder:text-black/35"
          />
        </form>

        {/* Account (moved here from the top bar on phones) */}
        {user ? (
          <Link
            to="/profile"
            onClick={closeMenu}
            className="mx-7 mt-3 flex items-center gap-3 border border-[var(--line)] px-4 py-3.5 font-[Inter,system-ui,sans-serif] text-[15px] font-medium transition-colors hover:border-[var(--ink)]"
          >
            <Icon name="account" />
            <span className="flex-1">My account</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <Link
            to="/login"
            onClick={closeMenu}
            className="mx-7 mt-3 flex items-center gap-3 bg-[var(--ink)] px-4 py-3.5 font-[Inter,system-ui,sans-serif] text-[15px] font-medium text-[var(--ivory)] transition-colors hover:bg-[var(--clay)]"
          >
            <Icon name="account" />
            <span className="flex-1">Sign in / Create account</span>
            <span aria-hidden="true">→</span>
          </Link>
        )}

        <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-7 py-5">
          {primaryLinks.map(([label, to]) => <Link key={label} to={to} onClick={closeMenu} className="block border-b border-[var(--line)] py-3 font-[Inter,system-ui,sans-serif] text-[28px] font-semibold tracking-[-.03em]">{label}</Link>)}
          <p className="pb-2 pt-6 text-[11px] font-semibold uppercase tracking-[.16em] text-[var(--clay)]">More</p>
          {moreLinks.map(([label, to]) => <Link key={label} to={to} onClick={closeMenu} className="block py-2 text-[15px] font-medium">{label}</Link>)}
        </nav>
        {logoutError && menuOpen && (
          <p role="alert" className="px-7 py-2 text-xs text-[var(--clay)]">
            {logoutError}
          </p>
        )}
        <div className="flex gap-6 border-t border-[var(--line)] px-7 py-5 text-[11px] uppercase tracking-[.12em]">
          <Link to="/seller" onClick={closeMenu}>Vendor dashboard</Link>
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






