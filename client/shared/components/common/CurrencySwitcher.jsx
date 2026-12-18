import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { FiCheck, FiChevronUp, FiSearch } from 'react-icons/fi'
import {
  CURRENCY_SYMBOLS,
  availableCurrencies,
  currencyName,
  displayCurrencies,
  getCurrency,
  rateText,
  setCurrency
} from '@shared/utils/formatPrice.js'

const MESSAGE_TIME = 4000

// Long signs such as "CHF" get smaller text so they fit in the circle
const signSize = sign => (sign.length > 2 ? 'text-[10px]' : 'text-sm')

// Floating button in the bottom left corner that picks the currency of every price
const CurrencySwitcher = () => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const boxRef = useRef(null)
  const { pathname } = useLocation()
  const current = getCurrency()
  const [message, setMessage] = useState(null) // shown after a change
  // The rate is only mentioned when a real one was loaded
  const showRate = current !== 'INR' && availableCurrencies().length > 1

  // The message leaves by itself
  useEffect(() => {
    if (!message) return undefined

    const timer = setTimeout(() => setMessage(null), MESSAGE_TIME)
    return () => clearTimeout(timer)
  }, [message])

  // Close on a click outside, or with the Escape key
  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = event => {
      if (!boxRef.current.contains(event.target)) setOpen(false)
    }
    const onKeyDown = event => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const choose = currency => {
    // A new object each time, so the timer starts again on every change
    if (currency !== current) setMessage({ currency })
    setCurrency(currency)
    setOpen(false)
  }

  const words = search.trim().toLowerCase()
  const matches = displayCurrencies().filter(currency =>
    `${currency} ${currencyName(currency)}`.toLowerCase().includes(words)
  )

  const toggle = () => {
    setSearch('')
    setOpen(value => !value)
  }

  // The panels have a sidebar on the left, and the checkout has its own bar at
  // the bottom of small screens: keep clear of both
  const position = /^\/(admin|seller)(\/|$)/.test(pathname)
    ? 'bottom-5 z-30 lg:left-[276px]'
    : `z-40 ${pathname === '/order' ? 'bottom-24 lg:bottom-5' : 'bottom-5'}`

  return (
    <div ref={boxRef} className={`fixed left-4 sm:left-5 ${position}`}>
      {/* Always on the page, so screen readers announce the message */}
      <div role='status' className='pointer-events-none absolute bottom-full left-0 mb-3 w-max max-w-[calc(100vw-32px)]'>
        {message && !open && (
          <div className='flex items-center gap-3 rounded-2xl bg-ink py-3 pl-3 pr-5 text-ivory shadow-[0_18px_50px_rgba(var(--ink-rgb),.25)]'>
            <span className='grid size-8 shrink-0 place-items-center rounded-full bg-clay text-white'>
              <FiCheck aria-hidden='true' className='size-4' />
            </span>
            <span>
              <span className='block text-sm font-semibold'>
                Prices are now in {currencyName(message.currency)} ({CURRENCY_SYMBOLS[message.currency]})
              </span>
              {showRate && (
                <span className='block text-xs text-ivory/70'>
                  Converted at {rateText(current)}
                </span>
              )}
            </span>
          </div>
        )}
      </div>

      {open && (
        <div className='absolute bottom-full left-0 mb-3 w-72 max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-[0_18px_50px_rgba(var(--ink-rgb),.18)]'>
          <p className='px-3 pb-2 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
            Choose currency
          </p>
          <label className='relative mb-2 block'>
            <span className='sr-only'>Search currency</span>
            <FiSearch aria-hidden='true' className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft' />
            <input
              type='search'
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder='Search currency'
              autoFocus
              className='h-10 w-full rounded-xl border border-line bg-ivory pl-9 pr-3 text-sm outline-none focus:border-clay'
            />
          </label>
          <div className='max-h-[min(42vh,320px)] overflow-y-auto overscroll-contain'>
          {matches.length === 0 && <p className='px-3 py-4 text-sm text-ink-soft'>No currency found.</p>}
          {matches.map(currency => {
            const active = currency === current

            return (
              <button
                key={currency}
                type='button'
                onClick={() => choose(currency)}
                aria-pressed={active}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${active ? 'bg-ivory' : 'hover:bg-ivory'}`}
              >
                <span className={`grid size-9 shrink-0 place-items-center rounded-full font-semibold ${signSize(CURRENCY_SYMBOLS[currency])} ${active ? 'bg-clay text-white' : 'bg-stone text-ink'}`}>
                  {CURRENCY_SYMBOLS[currency]}
                </span>
                <span className='min-w-0 flex-1'>
                  <span className='block text-sm font-semibold leading-tight text-ink'>{currency}</span>
                  <span className='block truncate text-xs text-ink-soft'>{currencyName(currency)}</span>
                </span>
                {active && <FiCheck aria-hidden='true' className='size-4 text-clay' />}
              </button>
            )
          })}
          </div>
        </div>
      )}

      <button
        type='button'
        onClick={toggle}
        aria-expanded={open}
        aria-label={`Currency: ${currencyName(current)}. Change currency`}
        className='flex h-12 items-center gap-2.5 rounded-full border border-line bg-white/95 p-1.5 sm:pr-4 text-sm font-semibold text-ink shadow-[0_10px_30px_rgba(var(--ink-rgb),.18)] backdrop-blur transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none'
      >
        <span className={`grid size-9 place-items-center rounded-full bg-ink text-ivory ${signSize(CURRENCY_SYMBOLS[current])}`}>
          {CURRENCY_SYMBOLS[current]}
        </span>
        {/* only the sign on phones, so the button covers less of the page */}
        <span className='hidden sm:inline'>{current}</span>
        <FiChevronUp aria-hidden='true' className={`hidden sm:block size-4 text-ink-soft transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
    </div>
  )
}

export default CurrencySwitcher
