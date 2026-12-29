import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import {
  addToWishlistThunk,
  removeFromWishlistThunk
} from '@shared/redux/thunks/wishlist.thunk.js'
import { addToCartThunk } from '@shared/redux/thunks/cart.thunk.js'
import { formatPrice } from '@shared/utils/formatPrice.js'
import QuickAddSheet from './QuickAddSheet.jsx'
import { SkeletonImage } from '../common/Skeleton.jsx'
import { getPublicProductBySlug } from '@shared/api/products.api.js'
import { imageSrcSet, resizedImage } from '@shared/utils/image.js'

const prefetchedSlugs = new Set()

// Warm the product detail cache when the shopper hovers or focuses a card
const prefetchProductDetail = slug => {
  if (!slug || prefetchedSlugs.has(slug)) return
  prefetchedSlugs.add(slug)
  getPublicProductBySlug(slug).catch(() => {
    prefetchedSlugs.delete(slug)
  })
}

/*
  ORLA product card — matches the storefront card size for size.

  Measured on the site at 1440px wide:
    slider card  340px wide · photo 340×425 (4:5) · info 94px  → 519px tall
    grid card    fills its column · 4:5 photo · 12px info spacing

  Collection info block:
    seller 9px · name 16px/1.2 · price and rating 13px

  Props
    product      your product object (images[], seller, price, comparePrice …)
                 badges: product.badges ['Bestseller', {label, tone}], product.badge, product.tags,
                 product.createdAt / isNew — see getBadges below
    layout       'card'   (default) fills whatever width its parent gives it
                 'slider' fixed width like the Bestsellers slider: clamp(250px, 24vw, 340px), 72vw on mobile
                 'grid'   collection tile with spaced columns and compact product details
    href         link to the product page (default: /products/<slug or id>)
    wishlisted   initial wishlist state
    onWishlist   (product, isOn) => void
*/

const LAYOUT = {
  card: 'w-full',
  slider: 'w-[clamp(250px,24vw,340px)] shrink-0 max-[600px]:w-[72vw]',
  grid: 'w-full'
}

const HeartIcon = () => (
  <svg
    viewBox='0 0 24 24'
    aria-hidden='true'
    className='h-[18px] w-[18px] stroke-current [stroke-width:1.5]'
  >
    <path d='M12 20.5s-7.5-4.6-9.3-9.4C1.6 8 3.6 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.9 1.3-1.8 2.9-2.9 4.9-2.9 3.5 0 5.5 3.5 4.4 6.6-1.8 4.8-9.3 9.4-9.3 9.4z' />
  </svg>
)

const quickClass =
  'absolute inset-x-0 bottom-0 block translate-y-[101%] bg-ink p-[15px] text-center text-[12.5px] font-semibold uppercase leading-5 tracking-[0.1em] text-ivory [transition:translate_450ms_cubic-bezier(.22,.61,.36,1),background-color_300ms_ease] hover:bg-clay focus-visible:translate-y-0 group-hover:translate-y-0 [@media(hover:none)]:translate-y-0 max-[600px]:truncate max-[600px]:whitespace-nowrap max-[600px]:px-1.5 max-[600px]:py-2 max-[600px]:text-[10px] max-[600px]:leading-4 max-[600px]:tracking-[0.06em]'

/* ---------- Badges ----------
   Dynamic, top-left on the photo. Only ONE is shown: the first match in this order:
     1. product.badges  — ['Bestseller', { label: 'Online only', tone: 'ivory' }]
     2. product.badge   — 'Limited'
     3. product.tags    — only tags that match a known badge (new, bestseller, limited, trending, exclusive, eco)
     4. automatic       — "−20%" when on sale, "Sold out" / "Only 3 left" from product stock
   "New" only shows when you send it, or when product.createdAt is within NEW_DAYS. */
const NEW_DAYS = 30
const MAX_BADGES = 1 // only the most important badge is shown
const KNOWN_TAGS = [
  'new',
  'bestseller',
  'best seller',
  'limited',
  'trending',
  'exclusive',
  'eco',
  'sustainable',
  'online only'
]

const TONES = {
  ink: 'bg-ink text-ivory',
  clay: 'bg-clay text-ivory',
  ivory: 'bg-ivory text-ink',
  stone: 'bg-stone text-ink',
  ok: 'bg-ok text-ivory',
  warn: 'bg-warn text-ivory'
}

/* pick a colour from the label when none is given */
const toneFor = label => {
  const l = label.toLowerCase()
  if (l.startsWith('-') || l.includes('sale') || l.includes('off'))
    return 'clay'
  if (l.includes('sold out')) return 'stone'
  if (l.includes('left') || l.includes('low stock')) return 'warn'
  if (l.includes('eco') || l.includes('sustainable')) return 'ok'
  if (l.includes('best') || l.includes('exclusive') || l.includes('online'))
    return 'ivory'
  return 'ink'
}

const titleCase = t => t.replace(/\b\w/g, c => c.toUpperCase())

const getBadges = (product, { onSale, discount }) => {
  const list = []
  const addBadge = badge => {
    if (!badge) return

    let badgeData = badge
    if (typeof badge === 'string') {
      badgeData = { label: badge }
    }

    const label = String(badgeData.label || '').trim()
    const alreadyAdded = list.some(
      item => item.label.toLowerCase() === label.toLowerCase()
    )
    if (!label || alreadyAdded) return

    const tone = TONES[badgeData.tone] ? badgeData.tone : toneFor(label)
    list.push({ label, tone })
  }

  const stock = Number(product.stock)
  const hasStock = product.stock != null
  const soldOut = product.inStock === false || (hasStock && stock <= 0)

  // stock first: it matters most to a shopper
  if (soldOut) {
    addBadge('Sold out')
  } else if (hasStock && stock <= 5) {
    addBadge(`Only ${stock} left`)
  }

  if (onSale && !soldOut) addBadge(`-${discount}%`)

  const productBadges = Array.isArray(product.badges) ? product.badges : []
  productBadges.forEach(addBadge)
  addBadge(product.badge)

  const matchingTags = (product.tags || []).filter(
    tag => typeof tag === 'string' && KNOWN_TAGS.includes(tag.toLowerCase())
  )
  matchingTags.forEach(tag => addBadge(titleCase(tag)))

  const created = product.createdAt ? new Date(product.createdAt) : null
  const recentlyAdded =
    created && Date.now() - created.getTime() < NEW_DAYS * 864e5
  if (product.isNew || recentlyAdded) addBadge('New')

  return list.slice(0, MAX_BADGES)
}

const ProductCard = ({
  product,
  layout = 'card',
  href,
  rank,
  wishlisted = false,
  onWishlist
}) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { initialized, user } = useSelector(state => state.auth)
  const wishlistItems = useSelector(state => state.wishlist.items)
  const [isOn, setIsOn] = useState(wishlisted)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [wishlistLoading, setWishlistLoading] = useState(false)
  const [wishlistError, setWishlistError] = useState('')
  const [cartOptionsOpen, setCartOptionsOpen] = useState(false)
  const [cartLoading, setCartLoading] = useState(false)
  const [cartError, setCartError] = useState('')
  const isGrid = layout === 'grid'

  const image = product.images?.[0]?.url || product.image
  // The last photo, shown when the shopper hovers the card. Catalogue file names
  // are "<product>-<colour>-image-NN", so stay within the first photo's colour.
  const photos = (product.images || []).map(item => item?.url).filter(Boolean)
  const colourPrefix = image?.includes('-image-')
    ? `${image.split('-image-')[0]}-image-`
    : ''
  const lastImage = photos.filter(url => url.startsWith(colourPrefix)).at(-1)
  // A hover photo that fails to load is dropped, so it never covers a good one
  const [brokenImage, setBrokenImage] = useState('')
  const [canHover, setCanHover] = useState(false)
  const hoverImage =
    lastImage !== image && lastImage !== brokenImage ? lastImage : undefined

  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setCanHover(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const productId = product._id || product.id
  const variants = Array.isArray(product.variants) ? product.variants : []
  const availableVariants = variants.filter(variant => Number(variant.stock) > 0)
  const title = product.title || product.name || 'Product'
  const sellerName =
    product.sellerName || product.seller?.storeName || product.seller?.name
  const isWishlisted =
    isOn ||
    wishlistItems.some(item => {
      const savedProductId = item.productId?._id || item.productId
      return String(savedProductId) === String(productId)
    })

  // Card always shows the product's own price/stock, never a variant's.
  const price = Number.isFinite(Number(product.price))
    ? Number(product.price)
    : product.pricePaise != null
      ? Number(product.pricePaise) / 100
      : null

  const comparePrice = Number.isFinite(Number(product.comparePrice))
    ? Number(product.comparePrice)
    : product.compareAtPricePaise != null
      ? Number(product.compareAtPricePaise) / 100
      : null

  const onSale =
    price != null && comparePrice != null && comparePrice > price
  const discount = onSale ? Math.round((1 - price / comparePrice) * 100) : 0
  const badges = getBadges(product, { onSale, discount })
  const link = href || `/products/${product.slug || product._id || product.id}`
  const rating = Number(product.rating || 0)
  const reviews = Number(product.reviewCount ?? product.reviews ?? 0)

  const toggleWish = async () => {
    if (!initialized) return

    if (!user) {
      navigate('/login')
      return
    }

    if (!productId) {
      setWishlistError('This product cannot be added to your wishlist.')
      return
    }

    const next = !isWishlisted
    setWishlistError('')
    setWishlistLoading(true)

    try {
      const action = next
        ? addToWishlistThunk(productId)
        : removeFromWishlistThunk(productId)
      await dispatch(action).unwrap()
      setIsOn(next)
      onWishlist?.(product, next)
    } catch (error) {
      setWishlistError(
        typeof error === 'string' ? error : 'Unable to update wishlist.'
      )
    } finally {
      setWishlistLoading(false)
    }
  }

  const addVariantToCart = async variant => {
    if (!initialized) return

    if (!productId || !variant?._id) {
      setCartError('This product cannot be added to your cart.')
      return
    }

    setCartError('')
    setCartLoading(true)

    try {
      await dispatch(
        addToCartThunk({
          productId,
          variantId: variant._id,
          quantity: 1,
          title,
          slug: product.slug,
          image: image || null,
          name: variant.variantName || '',
          pricePaise: Number(variant.price),
          trackInventory: true,
          stockQuantity: Number(variant.stock)
        })
      ).unwrap()
      setCartOptionsOpen(false)
    } catch (error) {
      setCartError(
        typeof error === 'string' ? error : 'Unable to add this item to your cart.'
      )
    } finally {
      setCartLoading(false)
    }
  }

  const handleCartButton = event => {
    event.preventDefault()
    event.stopPropagation()

    if (!initialized) return
    if (availableVariants.length === 0) {
      setCartError('This product is currently out of stock.')
      return
    }

    setCartError('')
    if (availableVariants.length === 1) {
      addVariantToCart(availableVariants[0])
      return
    }

    setCartOptionsOpen(true)
  }

  return (
    <article
      className={`content-in group relative flex flex-col font-sans text-ink ${
        LAYOUT[layout] || LAYOUT.card
      }`}
    >
      <div
        className={`relative w-full overflow-hidden bg-stone ${
          !image ? 'aspect-[4/5]' : imageLoaded ? '' : 'aspect-[2/3]'
        }`}
      >
        <Link
          to={link}
          aria-label={`View ${title}`}
          className='block w-full'
          onMouseEnter={() => prefetchProductDetail(product.slug)}
          onFocus={() => prefetchProductDetail(product.slug)}
        >
          {image ? (
            <>
              {/* First photo. With a second photo it stays still; without one it zooms a little on hover */}
              <SkeletonImage
                src={resizedImage(image, 700)}
                srcSet={imageSrcSet(image, [360, 540, 700])}
                sizes={
                  layout === 'slider'
                    ? '(max-width: 640px) 72vw, min(340px, 24vw)'
                    : '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
                }
                onLoadChange={setImageLoaded}
                fade={false}
                alt={sellerName ? `${title} by ${sellerName}` : title}
                loading='lazy'
                decoding='async'
                className={`block h-auto w-full object-contain ease-[cubic-bezier(.22,.61,.36,1)] ${
                  hoverImage
                    ? 'transition-transform duration-700 [@media(hover:hover)]:group-hover:-translate-x-1/4'
                    : 'transition-transform duration-1000'
                }`}
              />

              {/* Second photo: waits just off the right edge and slides in on hover (mouse devices only) */}
              {hoverImage && canHover && (
                <img
                  src={resizedImage(hoverImage, 700)}
                  srcSet={imageSrcSet(hoverImage, [360, 540, 700])}
                  sizes={
                    layout === 'slider'
                      ? '(max-width: 640px) 72vw, min(340px, 24vw)'
                      : '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
                  }
                  alt=''
                  aria-hidden='true'
                  loading='lazy'
                  decoding='async'
                  data-no-fallback
                  onError={() => setBrokenImage(lastImage)}
                  className='absolute inset-0 block h-full w-full translate-x-full object-contain object-top transition-transform duration-700 ease-[cubic-bezier(.22,.61,.36,1)] [@media(hover:hover)]:group-hover:translate-x-0'
                />
              )}
            </>
          ) : (
            <span className='flex h-full items-center justify-center text-[11px] uppercase tracking-[0.14em] text-ink-soft'>
              No image
            </span>
          )}
        </Link>

        {rank != null && (
          <span
            aria-hidden='true'
            className='pointer-events-none absolute bottom-[6px] left-[14px] font-body text-[44px] font-semibold leading-none tracking-[-0.04em] text-ivory drop-shadow-[0_0_24px_rgba(var(--ink-rgb),.25)] transition-opacity duration-300 ease-[ease] group-hover:opacity-0 [@media(hover:none)]:hidden'
          >
            {String(rank).padStart(2, '0')}
          </span>
        )}

        {badges.length > 0 && (
          <ul
            aria-label='Product labels'
            className='pointer-events-none absolute left-0 top-3.5 flex max-w-[calc(100%-64px)] flex-col items-start gap-1.5'
          >
            {badges.map(b => (
              <li
                key={b.label}
                className={`truncate py-1 pl-3.5 pr-3 text-[11px] font-medium uppercase leading-[1.6] tracking-[0.08em] max-[600px]:pl-2.5 max-[600px]:pr-2 max-[600px]:text-[10px] ${
                  TONES[b.tone]
                }`}
              >
                {b.label}
              </li>
            ))}
          </ul>
        )}

        <button
          type='button'
          onClick={toggleWish}
          disabled={!initialized || wishlistLoading}
          aria-label={`${isWishlisted ? 'Remove' : 'Save'} ${title} ${
            isWishlisted ? 'from' : 'to'
          } wishlist`}
          aria-pressed={isWishlisted}
          aria-busy={wishlistLoading}
          className={`absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-ivory transition-transform duration-300 ease-[cubic-bezier(.22,.61,.36,1)] hover:scale-110 disabled:cursor-wait disabled:opacity-60 ${
            isWishlisted
              ? 'text-clay [&_svg]:fill-clay'
              : 'text-ink [&_svg]:fill-none'
          }`}
        >
          <HeartIcon />
        </button>

        {wishlistError && (
          <span
            role='alert'
            className='absolute right-3 top-14 z-10 max-w-[calc(100%-24px)] bg-ivory px-2 py-1 text-[10px] leading-4 text-bad shadow-sm'
          >
            {wishlistError}
          </span>
        )}

        {cartError && (
          <span
            role='alert'
            className='absolute right-3 top-[88px] z-10 max-w-[calc(100%-24px)] bg-ivory px-2 py-1 text-[10px] leading-4 text-bad shadow-sm'
          >
            {cartError}
          </span>
        )}

        {cartOptionsOpen && (
          <QuickAddSheet
            product={product}
            image={image}
            variants={variants}
            loading={cartLoading}
            error={cartError}
            onAdd={addVariantToCart}
            onClose={() => {
              setCartOptionsOpen(false)
              setCartError('')
            }}
          />
        )}

        {badges.some(b => b.label === 'Sold out') ? (
          <span className={`${quickClass} !bg-stone !text-ink-soft`}>
            Sold out
          </span>
        ) : variants.length > 0 ? (
          <button
            type='button'
            onClick={handleCartButton}
            disabled={!initialized || cartLoading || availableVariants.length === 0}
            aria-busy={cartLoading}
            className={`${quickClass} disabled:cursor-not-allowed disabled:!bg-stone disabled:!text-ink-soft`}
          >
            {cartLoading
              ? 'Adding…'
              : availableVariants.length === 0
                ? 'Sold out'
                : availableVariants.length > 1
                  ? 'Choose options'
                  : 'Add to bag'}
          </button>
        ) : (
          <Link to={link} className={quickClass}>
            View product
          </Link>
        )}
      </div>

      <div className={isGrid ? 'pt-3' : 'pt-3.5'}>
        <p
          className={
            isGrid
              ? 'mb-1.5 truncate text-[9px] font-semibold uppercase leading-[1.4] tracking-[0.16em] text-clay'
              : 'mb-1.5 truncate text-[10px] font-semibold uppercase leading-[1.4] tracking-[0.16em] text-clay'
          }
        >
          {sellerName || ' '}
        </p>

        <h3
          className={
            isGrid
              ? 'truncate font-display text-base font-medium leading-[1.2] tracking-[-0.025em]'
              : 'truncate font-display text-[15px] font-medium leading-[1.3] tracking-[-0.02em] max-[600px]:text-[14px]'
          }
        >
          <Link
            to={link}
            className='transition-colors duration-300 hover:text-clay focus-visible:text-clay'
          >
            {title}
          </Link>
        </h3>

        <div
          className={
            isGrid
              ? 'mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] leading-[1.5]'
              : 'mt-2 flex items-center justify-between gap-3 text-[14px] leading-[1.5] max-[600px]:flex-wrap max-[600px]:gap-x-[10px] max-[600px]:gap-y-1 max-[600px]:text-[14px]'
          }
        >
          <span className='flex min-w-0 flex-wrap items-baseline gap-x-2 tabular-nums [&>*]:whitespace-nowrap'>
            {onSale && (
              <del
                className={`text-ink-soft ${
                  isGrid ? 'text-[12px]' : 'text-[13.5px]'
                }`}
              >
                {formatPrice(comparePrice)}
              </del>
            )}
            {price != null && (
              <b className='font-semibold'>{formatPrice(price)}</b>
            )}
          </span>

          {reviews > 0 && (
            <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap leading-5 ${
              isGrid ? 'text-[11px]' : 'text-[12.5px]'
            }`}
            title={`${rating.toFixed(1)} out of 5 from ${reviews} ${reviews === 1 ? 'review' : 'reviews'}`}
          >
            <span
              role='img'
              aria-label={`Rated ${rating.toFixed(1)} out of 5`}
              className='relative inline-block text-[13px] leading-none tracking-[1px] text-line'
            >
              <span aria-hidden='true'>★★★★★</span>
              <span
                aria-hidden='true'
                className='absolute inset-y-0 left-0 overflow-hidden text-clay'
                style={{ width: `${Math.min(100, Math.max(0, (rating / 5) * 100))}%` }}
              >
                ★★★★★
              </span>
            </span>
            <b className='font-semibold text-ink'>{rating.toFixed(1)}</b>
            <span className='text-ink-soft'>({reviews})</span>
          </span>
          )}
        </div>
      </div>
    </article>
  )
}

export default ProductCard
