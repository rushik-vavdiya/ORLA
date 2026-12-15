import { useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { formatUsdPrice } from '@shared/utils/formatPrice.js'
import {
  clearWishlistThunk,
  removeFromWishlistThunk
} from '@shared/redux/thunks/wishlist.thunk.js'
import { resizedImage } from '@shared/utils/image.js'

const WishlistDrawer = ({ open, onClose }) => {
  const dispatch = useDispatch()
  const closeButtonRef = useRef(null)
  const { items, loading, error } = useSelector(state => state.wishlist)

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
      className={`fixed inset-0 z-[150] bg-ink/45 transition-opacity duration-300 ease-[cubic-bezier(.22,.61,.36,1)] motion-reduce:transition-none ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      onClick={onClose}
      role='presentation'
    >
      <aside
        id='wishlist-drawer'
        role='dialog'
        aria-modal='true'
        aria-labelledby='wishlist-drawer-title'
        className={`absolute inset-y-0 right-0 flex w-[min(460px,94vw)] flex-col bg-ivory shadow-2xl transition-transform duration-500 ease-[cubic-bezier(.22,.61,.36,1)] motion-reduce:transition-none ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={event => event.stopPropagation()}
      >
        <header className='flex items-start justify-between border-b border-line px-6 py-5'>
          <div>
            <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
              Saved for later
            </p>
            <h2
              id='wishlist-drawer-title'
              className='mt-1 font-display text-2xl font-semibold'
            >
              Your wishlist
            </h2>
            <p className='mt-1 text-xs text-ink-soft'>
              {items.length} {items.length === 1 ? 'piece' : 'pieces'}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type='button'
            onClick={onClose}
            aria-label='Close wishlist'
            className='grid size-10 place-items-center border border-line transition-colors hover:bg-white'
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

        <div className='flex-1 overflow-y-auto px-6'>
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
              Loading your wishlist…
            </p>
          ) : items.length === 0 ? (
            <div className='py-14 text-center'>
              <p className='font-display text-xl font-medium'>
                Nothing saved yet
              </p>
              <p className='mt-2 text-sm text-ink-soft'>
                Tap the heart on a piece to keep it here.
              </p>
              <Link
                to='/collection'
                onClick={onClose}
                className='mt-6 inline-flex min-h-11 items-center justify-center bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.1em] text-ivory transition-colors hover:bg-clay'
              >
                Explore the collection
              </Link>
            </div>
          ) : (
            <ul className='divide-y divide-line'>
              {items.map(item => {
                const product =
                  item.productId && typeof item.productId === 'object'
                    ? item.productId
                    : null
                const productId = product?._id || item.productId
                const title = product?.title || 'Unavailable product'
                const image = product?.images?.[0]?.url
                const lowestPrice = product?.pricePaise ?? null

                return (
                  <li
                    key={item._id || `${item.userId}-${productId}`}
                    className='flex gap-4 py-5'
                  >
                    <Link
                      to={product?.slug ? `/products/${product.slug}` : '#'}
                      onClick={product?.slug ? onClose : undefined}
                      aria-label={product ? `View ${title}` : title}
                      className='h-28 w-[88px] shrink-0 overflow-hidden bg-stone'
                    >
                      {image ? (
                        <img
                          src={resizedImage(image, 240)}
                          alt=''
                          loading='lazy'
                          className='h-full w-full object-cover'
                        />
                      ) : (
                        <span className='grid h-full place-items-center text-[9px] uppercase tracking-[0.12em] text-ink-soft'>
                          No image
                        </span>
                      )}
                    </Link>

                    <div className='flex min-w-0 flex-1 flex-col items-start'>
                      <Link
                        to={product?.slug ? `/products/${product.slug}` : '#'}
                        onClick={product?.slug ? onClose : undefined}
                        className='line-clamp-2 font-display text-base font-medium leading-snug hover:text-clay'
                      >
                        {title}
                      </Link>
                      {lowestPrice != null && (
                        <p className='mt-2 text-sm font-semibold tabular-nums'>
                          {formatUsdPrice(lowestPrice / 100)}
                        </p>
                      )}
                      <button
                        type='button'
                        disabled={loading || !productId}
                        onClick={() =>
                          dispatch(removeFromWishlistThunk(productId))
                        }
                        className='mt-auto pt-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft underline underline-offset-4 transition-colors hover:text-clay disabled:cursor-not-allowed disabled:opacity-50'
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <footer className='border-t border-line px-6 py-4'>
          {items.length > 0 && (
            <button
              type='button'
              disabled={loading}
              onClick={() => dispatch(clearWishlistThunk())}
              className='mb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft underline underline-offset-4 transition-colors hover:text-clay disabled:cursor-not-allowed disabled:opacity-50'
            >
              Clear wishlist
            </button>
          )}
          <p className='text-xs leading-relaxed text-ink-soft'>
            Your wishlist is saved to your account and available when you sign
            in.
          </p>
        </footer>
      </aside>
    </div>
  )
}

export default WishlistDrawer
