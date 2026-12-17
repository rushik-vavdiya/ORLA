import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatPrice } from '@shared/utils/formatPrice.js'
import { getSwatchColor } from '@shared/utils/colorSwatch.js'
import { resizedImage } from '@shared/utils/image.js'

/*
  "Choose options" picker for a product card.
  Phone:   slides up from the bottom, full width.
  Desktop: centered popup.
  Shows color swatches and size buttons separately, like the product page.
*/

// "Chalk/10" -> { color: 'Chalk', size: '10' }.  "M" -> { color: '', size: 'M' }
function splitVariantName(name) {
  const parts = (name || '').split('/')
  if (parts.length > 1) {
    return { color: parts[0].trim(), size: parts[1].trim() }
  }
  return { color: '', size: parts[0].trim() }
}

function isInStock(variant) {
  return Number(variant.stock) > 0
}

function QuickAddSheet({ product, image, variants, loading, error, onAdd, onClose }) {
  // Add color and size to every variant
  const options = variants.map(variant => ({
    ...variant,
    ...splitVariantName(variant.variantName)
  }))

  // List of colors, without repeats
  const colors = []
  for (const option of options) {
    if (option.color && !colors.includes(option.color)) colors.push(option.color)
  }
  const hasColors = colors.length > 0

  // Start on the first color that has stock
  const firstInStock = options.find(option => option.color && isInStock(option))
  const [color, setColor] = useState(firstInStock ? firstInStock.color : colors[0] || '')
  const [size, setSize] = useState('')
  const [showSheet, setShowSheet] = useState(false)

  // Sizes for the chosen color (or all sizes when there are no colors)
  const sizes = options.filter(option => (hasColors ? option.color === color : true))

  // If there is only one in-stock size, choose it for the shopper
  const onlyOneSize =
    sizes.length === 1 && isInStock(sizes[0]) ? sizes[0] : null
  const selected = onlyOneSize || sizes.find(option => option.size === size)

  const priceToShow = selected ? selected.price / 100 : Number(product.pricePaise) / 100

  // Slide in after the first paint, close on Escape, lock page scroll
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShowSheet(true))

    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    document.body.style.overflow = 'hidden'

    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', closeOnEscape)
      document.body.style.overflow = ''
    }
    // Runs once when the sheet opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function chooseColor(newColor) {
    setColor(newColor)
    setSize('')
  }

  function handleAdd() {
    if (selected && isInStock(selected)) onAdd(selected)
  }

  let buttonText = 'Choose a size'
  if (loading) buttonText = 'Adding…'
  else if (selected && !isInStock(selected)) buttonText = 'Sold out'
  else if (selected) buttonText = 'Add to bag'

  // createPortal: render on <body>, so the card's overflow can't cut it off
  return createPortal(
    <div
      className={`fixed inset-0 z-[200] flex items-end justify-center bg-ink/50 transition-opacity duration-300 sm:items-center sm:p-6 ${
        showSheet ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={onClose}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='quick-add-title'
        onClick={event => event.stopPropagation()}
        className={`max-h-[88vh] w-full overflow-y-auto bg-ivory text-ink shadow-2xl transition-transform duration-300 ease-[cubic-bezier(.22,.61,.36,1)] sm:max-w-[460px] ${
          showSheet ? 'translate-y-0' : 'translate-y-full sm:translate-y-4'
        }`}
      >
        {/* Grab handle (phone only) */}
        <div className='flex justify-center pt-3 sm:hidden'>
          <span className='h-1 w-10 rounded-full bg-line' />
        </div>

        {/* Header: photo, name, price, close */}
        <div className='flex gap-4 border-b border-line p-5'>
          {image && (
            <img src={resizedImage(image, 240)} alt='' className='h-24 w-[76px] shrink-0 bg-stone object-cover' />
          )}
          <div className='min-w-0 flex-1'>
            <h2 id='quick-add-title' className='font-display text-lg font-semibold leading-tight tracking-[-0.02em]'>
              {product.title}
            </h2>
            <p className='mt-2 text-base font-semibold tabular-nums'>
              {Number.isFinite(priceToShow) ? formatPrice(priceToShow) : ''}
            </p>
          </div>
          <button
            type='button'
            onClick={onClose}
            aria-label='Close'
            className='-mr-2 -mt-2 grid size-10 shrink-0 place-items-center text-2xl leading-none text-ink-soft hover:text-ink'
          >
            ×
          </button>
        </div>

        <div className='space-y-6 p-5'>
          {/* Colors */}
          {hasColors && (
            <div>
              <p className='mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                Color — <span className='text-ink'>{color}</span>
              </p>
              <div className='flex flex-wrap gap-3'>
                {colors.map(colorName => {
                  const swatch = getSwatchColor(colorName)
                  const isChosen = colorName === color
                  return (
                    <button
                      key={colorName}
                      type='button'
                      title={colorName}
                      aria-label={colorName}
                      aria-pressed={isChosen}
                      onClick={() => chooseColor(colorName)}
                      className={`size-11 rounded-full border-2 p-[3px] transition-colors ${
                        isChosen ? 'border-ink' : 'border-transparent hover:border-line'
                      }`}
                    >
                      {swatch ? (
                        <span
                          className='block size-full rounded-full border border-line/60'
                          style={{ backgroundColor: swatch }}
                        />
                      ) : (
                        <span className='grid size-full place-items-center rounded-full border border-line bg-white text-[9px] font-semibold uppercase'>
                          {colorName.slice(0, 2)}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Sizes */}
          <div>
            <p className='mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Size</p>
            <div className='grid grid-cols-4 gap-2 sm:grid-cols-5'>
              {sizes.map(option => {
                const available = isInStock(option)
                const isChosen =
                  available && selected && selected._id === option._id
                return (
                  <button
                    key={option._id}
                    type='button'
                    disabled={!available}
                    aria-disabled={!available}
                    aria-pressed={isChosen}
                    title={
                      available ? option.size : `${option.size} — sold out`
                    }
                    aria-label={
                      available
                        ? `Size ${option.size}`
                        : `Size ${option.size}, sold out`
                    }
                    onClick={() => {
                      if (!available) return
                      setSize(option.size)
                    }}
                    className={`min-h-11 border px-2 text-sm transition-colors ${
                      !available
                        ? 'cursor-not-allowed border-line/70 bg-stone text-ink-soft/70 line-through opacity-70'
                        : isChosen
                          ? 'border-ink bg-ink text-ivory'
                          : 'border-line bg-white hover:border-ink'
                    }`}
                  >
                    {option.size}
                  </button>
                )
              })}
            </div>
            <p className='mt-3 min-h-5 text-xs text-ink-soft'>
              {selected && isInStock(selected) ? selected.stock + ' available' : ''}
            </p>
          </div>

          {error && (
            <p role='alert' className='text-sm text-bad'>
              {error}
            </p>
          )}

          <button
            type='button'
            onClick={handleAdd}
            disabled={!selected || !isInStock(selected) || loading}
            className='flex min-h-14 w-full items-center justify-between bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:bg-stone disabled:text-ink-soft'
          >
            <span>{buttonText}</span>
            <span aria-hidden='true'>→</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default QuickAddSheet
