import { useEffect, useRef } from 'react'
import { LuShoppingCart } from 'react-icons/lu'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { formatPrice } from '@shared/utils/formatPrice.js'
import {
  clearCartThunk,
  removeCartItemThunk,
  updateCartItemThunk
} from '@shared/redux/thunks/cart.thunk.js'
import { resizedImage } from '@shared/utils/image.js'

const checkoutPath = user => (user ? '/order' : '/login')

const CartDrawer = ({ open, onClose }) => {
  const dispatch = useDispatch()
  const closeButtonRef = useRef(null)
  const { items, subtotalPaise, totalItems, loading, error } = useSelector(
    state => state.cart
  )
  const user = useSelector(state => state.auth.user)

  useEffect(() => {
    if (!open) return undefined

    const previousOverflow = document.body.style.overflow
    const handleKeyDown = event => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={`fixed inset-0 z-[150] bg-ink/50 backdrop-blur-[2px] transition-opacity duration-300 ease-[cubic-bezier(.22,.61,.36,1)] motion-reduce:transition-none ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      onClick={onClose}
      role='presentation'
    >
      <aside
        id='cart-drawer'
        role='dialog'
        aria-modal='true'
        aria-labelledby='cart-drawer-title'
        className={`absolute inset-y-0 right-0 flex w-[min(480px,100vw)] flex-col bg-ivory shadow-[-30px_0_60px_-30px_rgba(var(--ink-rgb),0.45)] transition-transform duration-500 ease-[cubic-bezier(.22,.61,.36,1)] motion-reduce:transition-none ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={event => event.stopPropagation()}
      >
        <header className='flex items-start justify-between border-b border-line px-6 py-6 sm:px-8'>
          <div>
            <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
              Your selection
            </p>
            <h2
              id='cart-drawer-title'
              className='mt-1 font-display text-3xl font-semibold tracking-[-0.04em]'
            >
              Shopping <em className='font-editorial text-[1.08em] font-normal italic'>bag</em>
            </h2>
            <p className='mt-1 text-xs text-ink-soft'>
              {totalItems} {totalItems === 1 ? 'item' : 'items'}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type='button'
            onClick={onClose}
            aria-label='Close cart'
            className='grid size-11 place-items-center rounded-full border border-line transition-all duration-300 hover:rotate-90 hover:border-ink hover:bg-white'
          >
            <svg
              aria-hidden='true'
              viewBox='0 0 24 24'
              className='size-4'
              fill='none'
              stroke='currentColor'
              strokeWidth='1.5'
            >
              <path d='m6 6 12 12M18 6 6 18' />
            </svg>
          </button>
        </header>

        <div className='flex-1 overflow-y-auto px-6 sm:px-8'>
          {error && (
            <p
              className='my-5 border border-bad/25 bg-bad/10 px-4 py-3 text-sm text-bad'
              role='alert'
            >
              {error}
            </p>
          )}

          {loading && items.length === 0 ? (
            <p className='py-10 text-center text-sm text-ink-soft' role='status'>
              Loading your cart…
            </p>
          ) : items.length === 0 ? (
            <div className='flex min-h-full flex-col items-center justify-center px-4 py-12 text-center'>
              <div className='relative mb-8 grid size-32 place-items-center rounded-full border border-line bg-white shadow-[0_20px_40px_-24px_rgba(var(--clay-rgb),0.5)]'>
                <span aria-hidden='true' className='soon-ping absolute inset-0 rounded-full border border-clay/40' />
                <LuShoppingCart
                  className='soon-float size-[4.5rem] text-clay'
                  aria-hidden='true'
                />
              </div>
              <p className='mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-clay'>
                A little room for something special
              </p>
              <h3 className='font-display text-3xl font-semibold tracking-[-0.04em]'>
                Your bag is <em className='font-editorial text-[1.08em] font-normal italic'>empty</em>
              </h3>
              <p className='mt-3 max-w-[28ch] text-sm leading-relaxed text-ink-soft'>
                Discover considered pieces made to be worn and loved for years.
              </p>
              <Link
                to='/collection'
                onClick={onClose}
                className='group mt-8 inline-flex min-h-14 items-center justify-center gap-5 bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors hover:bg-clay'
              >
                Explore the collection
                <span aria-hidden='true' className='transition-transform duration-300 group-hover:translate-x-1.5'>→</span>
              </Link>
            </div>
          ) : (
            <ul className='divide-y divide-line'>
              {items.map(item => {
                return (
                  <li key={item.itemId} className='flex gap-5 py-6'>
                    <div className='editorial-image h-36 w-[108px] shrink-0 overflow-hidden bg-stone'>
                      {item.image ? (
                        <img
                          src={resizedImage(item.image, 240)}
                          alt=''
                          loading='lazy'
                          className='h-full w-full object-cover'
                        />
                      ) : (
                        <span className='grid h-full place-items-center text-[9px] uppercase tracking-[0.12em] text-ink-soft'>
                          No image
                        </span>
                      )}
                    </div>

                    <div className='flex min-w-0 flex-1 flex-col items-start'>
                      <p className='line-clamp-2 font-display text-[17px] font-semibold leading-snug tracking-[-0.02em]'>
                        {item.title}
                      </p>
                      {item.name && (
                        <p className='mt-1 text-[11px] uppercase tracking-[0.12em] text-ink-soft'>
                          {item.name}
                        </p>
                      )}
                      <p className='mt-2 text-sm font-semibold tabular-nums'>
                        {formatPrice(item.pricePaise / 100)}
                      </p>

                      <div className='mt-auto flex w-full items-center justify-between pt-3'>
                        <div
                          className='inline-flex items-center rounded-full border border-line bg-white'
                          aria-label={`Quantity: ${item.quantity}`}
                        >
                          <button
                            type='button'
                            aria-label={`Decrease ${item.title} quantity`}
                            disabled={loading || item.quantity <= 1}
                            onClick={() =>
                              dispatch(
                                updateCartItemThunk({
                                  itemId: item.itemId,
                                  quantity: item.quantity - 1
                                })
                              )
                            }
                            className='grid size-9 place-items-center rounded-full transition-colors hover:bg-ivory disabled:opacity-40'
                          >
                            −
                          </button>
                          <span className='min-w-8 text-center text-xs tabular-nums'>
                            {item.quantity}
                          </span>
                          <button
                            type='button'
                            aria-label={`Increase ${item.title} quantity`}
                            disabled={
                              loading ||
                              item.quantity >= 99 ||
                              (item.trackInventory &&
                                item.quantity >= item.stockQuantity)
                            }
                            onClick={() =>
                              dispatch(
                                updateCartItemThunk({
                                  itemId: item.itemId,
                                  quantity: item.quantity + 1
                                })
                              )
                            }
                            className='grid size-9 place-items-center rounded-full transition-colors hover:bg-ivory disabled:opacity-40'
                          >
                            +
                          </button>
                        </div>

                        <button
                          type='button'
                          disabled={loading}
                          onClick={() => dispatch(removeCartItemThunk(item.itemId))}
                          className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft underline underline-offset-4 transition-colors hover:text-clay disabled:opacity-50'
                        >
                          Remove
                        </button>
                      </div>
                      {!item.available && (
                        <p className='mt-2 text-xs text-bad'>
                          This quantity is no longer available.
                        </p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <footer className='border-t border-line bg-white px-6 py-6 sm:px-8'>
            <div className='flex items-baseline justify-between'>
              <span className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>Subtotal</span>
              <strong className='font-display text-2xl tabular-nums tracking-[-0.03em]'>
                {formatPrice(subtotalPaise / 100)}
              </strong>
            </div>
            <p className='mt-2 text-xs text-ink-soft'>
              The delivery charge is shown at checkout.
            </p>
            <Link
              to={checkoutPath(user)}
              state={user ? undefined : { from: '/order' }}
              type='button'
              onClick={onClose}
              className='group mt-5 inline-flex min-h-14 w-full items-center justify-between bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors duration-300 hover:bg-clay'
            >
              <span>{user ? 'Checkout' : 'Sign in to checkout'}</span>
              <span aria-hidden='true' className='transition-transform duration-300 group-hover:translate-x-1.5'>→</span>
            </Link>
            <button
              type='button'
              disabled={loading}
              onClick={() => dispatch(clearCartThunk())}
              className='mt-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft underline underline-offset-4 transition-colors hover:text-clay disabled:opacity-50'
            >
              Clear cart
            </button>
          </footer>
        )}
      </aside>
    </div>
  )
}

export default CartDrawer
