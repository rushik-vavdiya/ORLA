import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { addToCartThunk } from '@shared/redux/thunks/cart.thunk.js'
import { formatPrice } from '@shared/utils/formatPrice.js'
import {
  ESTIMATED_DELIVERY_DAYS,
  formatEstimatedDelivery
} from '@shared/utils/delivery.js'
import {
  FaCcAmex,
  FaCcApplePay,
  FaCcMastercard,
  FaCcPaypal,
  FaCcVisa,
  FaGooglePay,
  FaLock
} from 'react-icons/fa6'
import { getSwatchColor } from '@shared/utils/colorSwatch.js'

const PAYMENT_ICONS = [
  { Icon: FaCcVisa, label: 'Visa', color: '#1A1F71' },
  { Icon: FaCcMastercard, label: 'Mastercard', color: '#EB001B' },
  { Icon: FaCcAmex, label: 'American Express', color: '#2E77BC' },
  { Icon: FaCcPaypal, label: 'PayPal', color: '#003087' },
  { Icon: FaCcApplePay, label: 'Apple Pay', color: '#111111' },
  { Icon: FaGooglePay, label: 'Google Pay', color: '#4285F4' }
]

const isAvailable = variant => Number(variant.stock) > 0

// Variant names are stored as "Color/Size" (e.g. "Espresso/43").
// Split that into its two parts so color and size can render as
// separate swatch/size pickers instead of one flat "Espresso/43" button.
const parseVariantName = name => {
  const [first, second] = (name || '').split('/').map(part => part.trim())
  return second ? { color: first, size: second } : { color: '', size: first }
}

const ProductPurchasePanel = ({ product, onVariantChange = () => {} }) => {
  const dispatch = useDispatch()
  const { initialized } = useSelector(state => state.auth)
  const variants = Array.isArray(product.variants) ? product.variants : []
  const availableVariants = variants.filter(isAvailable)
  const parsedVariants = variants.map(variant => ({
    ...variant,
    ...parseVariantName(variant.variantName)
  }))
  const hasColors = parsedVariants.some(variant => variant.color)
  const colors = [...new Set(parsedVariants.map(v => v.color).filter(Boolean))]

  // Start on the first color that has stock (else the first color), so its
  // sizes show straight away without a click
  const [selectedColor, setSelectedColor] = useState(() =>
    hasColors
      ? parsedVariants.find(variant => variant.color && isAvailable(variant))
          ?.color || colors[0]
      : ''
  )
  const [selectedSize, setSelectedSize] = useState('')

  // Show the default color's images in the gallery on first load
  useEffect(() => {
    if (!selectedColor) return
    onVariantChange(
      parsedVariants.find(
        variant => variant.color === selectedColor && variant.images?.length
      )
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackType, setFeedbackType] = useState('success')

  const sizesForColor = parsedVariants.filter(variant =>
    hasColors ? variant.color === selectedColor : true
  )

  const selectedVariant =
    variants.length === 1
      ? variants[0]
      : sizesForColor.find(variant => variant.size === selectedSize)

  const noVariants = variants.length === 0

  // Show the selected variant's values. With no variants, show the
  // product's own values instead.
  const info = selectedVariant
    ? {
        pricePaise: selectedVariant.price,
        compareAtPricePaise: selectedVariant.comparablePrice,
        stockQuantity: selectedVariant.stock,
        trackInventory: true
      }
    : product
  const price = info.pricePaise != null ? Number(info.pricePaise) / 100 : null
  const comparePrice =
    info.compareAtPricePaise != null
      ? Number(info.compareAtPricePaise) / 100
      : null
  const onSale = price != null && comparePrice > price
  const inStock = !info.trackInventory || Number(info.stockQuantity) > 0

  const categoryNames = product.categories
    ?.map(category => category.name)
    .filter(Boolean)
    .join(' · ')
  const sellerName = product.seller?.storeName || 'Independent label'
  const sellerCity = product.seller?.storeAddress?.city

  const canAdd = noVariants
    ? inStock
    : Boolean(selectedVariant?._id) && isAvailable(selectedVariant)

  // Most the shopper can add: the server allows 99, and never more than stock
  const maxQuantity = info.trackInventory
    ? Math.max(1, Math.min(99, Number(info.stockQuantity) || 1))
    : 99
  const safeQuantity = Math.min(quantity, maxQuantity)

  const changeQuantity = value => {
    setQuantity(Math.min(maxQuantity, Math.max(1, value)))
    setFeedback('')
  }

  const handleAddToBag = async () => {
    if (!initialized || !canAdd || adding) return

    setAdding(true)
    setFeedback('')

    const image =
      selectedVariant?.images?.[0]?.url || product.images?.[0]?.url || null

    try {
      await dispatch(
        addToCartThunk(
          noVariants
            ? {
                productId: product._id,
                quantity: safeQuantity,
                title: product.title,
                slug: product.slug,
                image,
                name: '',
                pricePaise: Number(info.pricePaise),
                trackInventory: Boolean(info.trackInventory),
                stockQuantity: Number(info.stockQuantity)
              }
            : {
                productId: product._id,
                variantId: String(selectedVariant._id),
                quantity: safeQuantity,
                title: product.title,
                slug: product.slug,
                image,
                name: selectedVariant.variantName || '',
                pricePaise: Number(selectedVariant.price),
                trackInventory: true,
                stockQuantity: Number(selectedVariant.stock)
              }
        )
      ).unwrap()
      setFeedback(
        `Added ${safeQuantity} ${safeQuantity === 1 ? 'item' : 'items'} to your bag.`
      )
      setQuantity(1)
      setFeedbackType('success')
    } catch (error) {
      setFeedback(
        typeof error === 'string'
          ? error
          : 'Unable to add this item to your bag.'
      )
      setFeedbackType('error')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className='max-w-[520px] py-1 lg:sticky lg:top-8'>
      <p className='mb-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-clay'>
        {sellerName}
        {categoryNames ? ` · ${categoryNames}` : ''}
      </p>

      <h1 className='font-display text-[clamp(34px,4vw,56px)] font-medium leading-[1.04] tracking-[-0.045em]'>
        {product.title}
      </h1>

      <div className='mt-5 flex flex-wrap items-baseline gap-3 border-b border-line pb-5'>
        {!selectedVariant && variants.length > 1 && (
          <span className='text-xs uppercase tracking-[0.12em] text-ink-soft'>
            From
          </span>
        )}
        {price == null ? (
          <span className='text-sm text-ink-soft'>Price unavailable</span>
        ) : (
          <>
            {onSale && (
              <del className='text-sm text-ink-soft'>
                {formatPrice(comparePrice)}
              </del>
            )}
            <span className='text-xl font-semibold tabular-nums'>
              {formatPrice(price)}
            </span>
          </>
        )}
      </div>

      {variants.length > 1 && hasColors && (
        <fieldset className='mt-6 border-0 p-0'>
          <legend className='mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
            Color{selectedColor ? ` — ${selectedColor}` : ''}
          </legend>
          <div className='flex flex-wrap gap-3'>
            {colors.map(color => {
              const selected = color === selectedColor
              const swatch = getSwatchColor(color)

              return (
                <button
                  key={color}
                  type='button'
                  title={color}
                  aria-label={color}
                  aria-pressed={selected}
                  onClick={() => {
                    setSelectedColor(color)
                    setSelectedSize('')
                    setFeedback('')
                    // Show this color's images (first of its variants that has any)
                    onVariantChange(
                      parsedVariants.find(
                        variant => variant.color === color && variant.images?.length
                      )
                    )
                  }}
                  className={`size-10 rounded-full border-2 transition-all ${
                    selected ? 'border-ink' : 'border-transparent hover:border-line'
                  }`}
                  style={{ padding: 3 }}
                >
                  {swatch ? (
                    <span
                      className='block size-full rounded-full border border-line/60'
                      style={{ backgroundColor: swatch }}
                    />
                  ) : (
                    <span className='flex size-full items-center justify-center rounded-full border border-line bg-white text-[9px] font-semibold uppercase tracking-[0.04em]'>
                      {color.slice(0, 2)}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      {variants.length > 1 && (!hasColors || selectedColor) && (
        <fieldset className='mt-6 border-0 p-0'>
          <legend className='mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
            Size
          </legend>
          <div className='flex flex-wrap gap-2'>
            {sizesForColor.map(variant => {
              const available = isAvailable(variant)
              const selected = available && variant.size === selectedSize

              return (
                <button
                  key={variant._id}
                  type='button'
                  aria-pressed={selected}
                  aria-disabled={!available}
                  disabled={!available}
                  title={available ? variant.size : `${variant.size} — sold out`}
                  aria-label={
                    available
                      ? `Size ${variant.size}`
                      : `Size ${variant.size}, sold out`
                  }
                  onClick={() => {
                    if (!available) return
                    setSelectedSize(variant.size)
                    setFeedback('')
                    onVariantChange(variant)
                  }}
                  className={`min-w-12 border px-4 py-3 text-sm transition-colors ${
                    !available
                      ? 'cursor-not-allowed border-line/70 bg-stone text-ink-soft/70 line-through opacity-70'
                      : selected
                        ? 'border-ink bg-ink text-ivory'
                        : 'border-line bg-white hover:border-ink'
                  }`}
                >
                  {variant.size}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      <p className='mt-3 min-h-5 text-xs text-ink-soft' aria-live='polite'>
        {selectedVariant || noVariants
          ? inStock
            ? info.trackInventory
              ? `${info.stockQuantity} available`
              : 'In stock'
            : 'Currently out of stock.'
          : availableVariants.length === 0
            ? 'This product is currently unavailable.'
            : 'Select an option to check availability.'}
      </p>

      {canAdd && (
        <div className='mt-5 flex items-center justify-between'>
          <span
            id='quantity-label'
            className='text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'
          >
            Quantity
          </span>
          <div
            role='group'
            aria-labelledby='quantity-label'
            className='inline-flex items-center border border-line bg-white'
          >
            <button
              type='button'
              aria-label='Decrease quantity'
              onClick={() => changeQuantity(safeQuantity - 1)}
              disabled={safeQuantity <= 1}
              className='size-11 text-lg transition-colors hover:bg-stone disabled:cursor-not-allowed disabled:text-ink-soft/40'
            >
              −
            </button>
            <span
              aria-live='polite'
              className='min-w-12 text-center text-sm font-semibold tabular-nums'
            >
              {safeQuantity}
            </span>
            <button
              type='button'
              aria-label='Increase quantity'
              onClick={() => changeQuantity(safeQuantity + 1)}
              disabled={safeQuantity >= maxQuantity}
              className='size-11 text-lg transition-colors hover:bg-stone disabled:cursor-not-allowed disabled:text-ink-soft/40'
            >
              +
            </button>
          </div>
        </div>
      )}

      <button
        type='button'
        onClick={handleAddToBag}
        disabled={!initialized || !canAdd || adding}
        className='mt-4 inline-flex min-h-14 w-full items-center justify-between bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors duration-300 hover:bg-clay disabled:cursor-not-allowed disabled:bg-stone disabled:text-ink-soft'
      >
        <span>
          {adding
            ? 'Adding to bag'
            : noVariants
              ? inStock
                ? 'Add to bag'
                : 'Sold out'
              : availableVariants.length === 0
                ? 'Sold out'
                : selectedVariant
                  ? 'Add to bag'
                  : 'Choose an option'}
        </span>
        <span aria-hidden='true'>→</span>
      </button>

      {feedback && (
        <p
          role={feedbackType === 'error' ? 'alert' : 'status'}
          className={`mt-3 text-sm ${
            feedbackType === 'error' ? 'text-bad' : 'text-ok'
          }`}
        >
          {feedback}
        </p>
      )}

      <div className='mt-5 rounded border border-line bg-white/70 p-4'>
        <div className='flex items-center gap-3'>
          <span className='grid size-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700'>
            <FaLock aria-hidden='true' size={13} />
          </span>
          <div>
            <p className='text-[11px] font-semibold uppercase tracking-[0.12em]'>
              Secure checkout
            </p>
            <p className='mt-0.5 text-[11px] text-ink-soft'>
              Your details stay protected
            </p>
          </div>
        </div>
        <ul
          aria-label='Accepted payment methods'
          className='mt-4 grid grid-cols-6 gap-1.5 border-t border-line pt-3'
        >
          {PAYMENT_ICONS.map(({ Icon, label, color }) => (
            <li
              key={label}
              title={label}
              aria-label={label}
              className='grid h-9 min-w-0 place-items-center rounded border border-line/70 bg-ivory'
            >
              <Icon aria-hidden='true' size={23} style={{ color }} />
            </li>
          ))}
        </ul>
      </div>

      <ul className='mt-6 grid grid-cols-3 divide-x divide-line border border-line max-[600px]:grid-cols-1 max-[600px]:divide-x-0 max-[600px]:divide-y'>
        <li className='flex flex-col gap-1 p-3'>
          <span className='text-xs font-semibold'>Delivery</span>
          <span className='text-[11px] text-ink-soft'>
            Est. by {formatEstimatedDelivery()} · {ESTIMATED_DELIVERY_DAYS} days
          </span>
        </li>
        <li className='flex flex-col gap-1 p-3'>
          <span className='text-xs font-semibold'>Returns</span>
          <span className='text-[11px] text-ink-soft'>See our returns page</span>
        </li>
        <li className='flex flex-col gap-1 p-3'>
          <span className='text-xs font-semibold'>Ships from</span>
          <span className='truncate text-[11px] text-ink-soft'>
            {sellerCity || sellerName}
          </span>
        </li>
      </ul>

      <details open className='mt-6 border-y border-line'>
        <summary className='flex cursor-pointer list-none items-center justify-between py-4 text-[10px] font-semibold uppercase tracking-[0.14em]'>
          Product information
          <span aria-hidden='true' className='text-base font-normal'>
            +
          </span>
        </summary>
        <p className='pb-5 text-sm leading-7 text-ink-soft'>
          {product.description}
        </p>
      </details>

      <details className='border-b border-line'>
        <summary className='flex cursor-pointer list-none items-center justify-between py-4 text-[10px] font-semibold uppercase tracking-[0.14em]'>
          Shipping &amp; returns
          <span aria-hidden='true' className='text-base font-normal'>
            +
          </span>
        </summary>
        <p className='pb-5 text-sm leading-7 text-ink-soft'>
          Estimated delivery is about {ESTIMATED_DELIVERY_DAYS} days
          (by {formatEstimatedDelivery()} if you order today). The delivery
          charge is shown at checkout before you order. Return eligibility
          depends on the item and label — see our Returns page.
        </p>
      </details>
    </div>
  )
}

export default ProductPurchasePanel
