import { resizedImage } from '@shared/utils/image.js'
import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { FiChevronDown, FiEdit2, FiImage, FiLayers, FiSearch, FiTrash2, FiX } from 'react-icons/fi'
import {
  deleteVariantThunk,
  updateVariantThunk
} from '@shared/redux/thunks/variants.thunk.js'
import VariantImages from './VariantImages.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import { CURRENCY_SYMBOLS, convertAmount, fromPaise, toPaise } from '@shared/utils/formatPrice.js'
import { LOW_STOCK, groupByColor, splitName, stockState } from '../utils/variants.js'
import CurrencySelect from './CurrencySelect.jsx'
import ColorPhotos from './ColorPhotos.jsx'
import ColorSwatch from './ColorSwatch.jsx'

const inputClass =
  'h-10 w-full min-w-0 border border-line bg-white px-2.5 text-sm tabular-nums outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

const fieldLabelClass = 'mb-1 block truncate whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'

// Size, Price, Compare-at, Stock, actions: shared by the column heads and every row
const ROW_GRID = 'lg:grid-cols-[minmax(170px,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)_208px]'

// One variant: quick edits for price and stock, name / SKU / photos under "Edit"
const VariantRow = ({ variant, size, currency, onError }) => {
  const dispatch = useDispatch()
  const [confirm, confirmDialog] = useConfirm()
  const [form, setForm] = useState({
    variantName: variant.variantName,
    sku: variant.sku,
    currency,
    price: fromPaise(variant.price, currency),
    comparePrice: fromPaise(variant.comparablePrice, currency),
    stock: String(variant.stock)
  })
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const images = variant.images || []
  const symbol = CURRENCY_SYMBOLS[currency]

  // The currency was switched: rewrite this row's prices in the new one
  if (form.currency !== currency) {
    setForm(current => ({
      ...current,
      currency,
      price: convertAmount(current.price, current.currency, currency, variant.price),
      comparePrice: convertAmount(current.comparePrice, current.currency, currency, variant.comparablePrice)
    }))
  }

  const price = toPaise(form.price, form.currency, variant.price)
  const comparablePrice = toPaise(form.comparePrice, form.currency, variant.comparablePrice)
  const stock = Number(form.stock)
  const status = stockState(stock)
  const discount = comparablePrice > price && price > 0 ? Math.round((1 - price / comparablePrice) * 100) : 0

  const handleChange = event => {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value }))
  }

  const changed =
    form.variantName !== variant.variantName ||
    form.sku !== variant.sku ||
    price !== variant.price ||
    comparablePrice !== variant.comparablePrice ||
    stock !== variant.stock

  const handleSave = async () => {
    setBusy(true)
    onError('')

    const result = await dispatch(
      updateVariantThunk({
        id: variant._id,
        variantData: {
          variantName: form.variantName.trim(),
          sku: form.sku.trim(),
          price,
          comparablePrice,
          stock
        }
      })
    )

    setBusy(false)
    if (result.error) onError(result.payload || 'Could not save the variant')
  }

  const handleReset = () => {
    setForm({
      variantName: variant.variantName,
      sku: variant.sku,
      currency,
      price: fromPaise(variant.price, currency),
      comparePrice: fromPaise(variant.comparablePrice, currency),
      stock: String(variant.stock)
    })
  }

  const handleDelete = async () => {
    const ok = await confirm({
      title: 'Delete this variant?',
      message: `"${variant.variantName}" will be removed permanently.`,
      confirmLabel: 'Delete'
    })
    if (!ok) return

    setBusy(true)
    onError('')

    const result = await dispatch(deleteVariantThunk(variant._id))

    // On success the row disappears, so only reset the button when it failed
    if (result.error) {
      setBusy(false)
      onError(result.payload || 'Could not delete the variant')
    }
  }

  const id = `variant-${variant._id}`

  return (
    <li className={`relative transition-colors ${changed ? 'bg-clay/[0.04]' : ''}`}>
      {changed && <span aria-hidden='true' className='absolute inset-y-0 left-0 w-0.5 bg-clay' />}

      <div className={`grid gap-3 px-3 py-3 sm:px-5 lg:items-center lg:gap-4 ${ROW_GRID}`}>
        {/* Photo, size and SKU */}
        <div className='flex min-w-0 items-center gap-3'>
          <button
            type='button'
            onClick={() => setOpen(current => !current)}
            aria-label={`Photos of ${variant.variantName} (${images.length})`}
            className='relative grid size-14 shrink-0 place-items-center overflow-hidden border border-line bg-stone/60 transition-colors hover:border-clay'
          >
            {images[0] ? (
              <img loading='lazy' decoding='async' src={resizedImage(images[0].url, 120)} alt='' className='size-full object-cover' />
            ) : (
              <FiImage aria-hidden='true' className='size-5 text-ink-soft' />
            )}
            <span className='absolute bottom-0 right-0 min-w-5 bg-ink/85 px-1 text-center text-[10px] font-semibold leading-4 text-white'>
              {images.length}
            </span>
          </button>

          <div className='min-w-0'>
            <div className='flex flex-wrap items-center gap-2'>
              <span className='font-display text-base font-semibold leading-tight'>{size || variant.variantName}</span>
              {status.chip && (
                <span className={`border px-1.5 py-px text-[10px] font-semibold uppercase tracking-[0.08em] ${status.chip}`}>
                  {status.label}
                </span>
              )}
            </div>
            <p className='mt-0.5 truncate font-mono text-[11px] text-ink-soft' title={variant.sku}>{variant.sku}</p>
          </div>
        </div>

        {/* Quick edits */}
        <div className='grid grid-cols-3 gap-3 lg:contents'>
          <div className='min-w-0'>
            <label htmlFor={`${id}-price`} className={`${fieldLabelClass} lg:sr-only`}>Price ({symbol})</label>
            <input id={`${id}-price`} name='price' type='number' min='0' step='0.01' value={form.price} onChange={handleChange} className={inputClass} />
          </div>
          <div className='min-w-0'>
            <label htmlFor={`${id}-compare`} className={`${fieldLabelClass} lg:sr-only`}>Compare ({symbol})</label>
            <div className='relative'>
              <input id={`${id}-compare`} name='comparePrice' type='number' min='0' step='0.01' value={form.comparePrice} onChange={handleChange} className={`${inputClass} ${discount ? 'sm:pr-12' : ''}`} />
              {discount > 0 && (
                <span className='pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 text-[10px] font-semibold text-ok sm:block'>
                  −{discount}%
                </span>
              )}
            </div>
          </div>
          <div className='min-w-0'>
            <label htmlFor={`${id}-stock`} className={`${fieldLabelClass} lg:sr-only`}>Stock</label>
            <div className='relative'>
              <span aria-hidden='true' title={status.label} className={`pointer-events-none absolute left-2.5 top-1/2 size-2 -translate-y-1/2 rounded-full ${status.dot}`} />
              <input id={`${id}-stock`} name='stock' type='number' min='0' step='1' value={form.stock} onChange={handleChange} aria-describedby={`${id}-stock-state`} className={`${inputClass} pl-7`} />
              <span id={`${id}-stock-state`} className='sr-only'>{status.label}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className='flex items-center justify-end gap-1.5'>
          {changed && (
            <button
              type='button'
              onClick={handleReset}
              disabled={busy}
              className='h-9 px-2 text-xs font-medium text-ink-soft transition-colors hover:text-ink'
            >
              Undo
            </button>
          )}
          <button
            type='button'
            onClick={handleSave}
            disabled={!changed || busy}
            className={`h-9 px-3.5 text-xs font-semibold tracking-wide transition-colors disabled:cursor-not-allowed ${
              changed ? 'bg-ink text-ivory hover:bg-clay' : 'border border-line text-ink-soft opacity-60'
            }`}
          >
            {busy && changed ? 'Saving…' : 'Save'}
          </button>
          <button
            type='button'
            onClick={() => setOpen(current => !current)}
            aria-expanded={open}
            aria-controls={`${id}-details`}
            aria-label={`Edit name, SKU and photos of ${variant.variantName}`}
            title='Name, SKU and photos'
            className={`grid size-9 place-items-center border transition-colors ${open ? 'border-ink bg-ink text-ivory' : 'border-line text-ink-soft hover:border-ink hover:text-ink'}`}
          >
            <FiEdit2 aria-hidden='true' className='size-3.5' />
          </button>
          <button
            type='button'
            onClick={handleDelete}
            disabled={busy}
            aria-label={`Delete ${variant.variantName}`}
            title='Delete variant'
            className='grid size-9 place-items-center border border-line text-ink-soft transition-colors hover:border-bad hover:bg-bad hover:text-white disabled:cursor-not-allowed disabled:opacity-40'
          >
            <FiTrash2 aria-hidden='true' className='size-3.5' />
          </button>
          {confirmDialog}
        </div>
      </div>

      {open && (
        <div id={`${id}-details`} className='border-t border-dashed border-line bg-ivory/50 px-4 py-4 sm:px-5'>
          <div className='grid gap-3 sm:grid-cols-2'>
            <div>
              <label htmlFor={`${id}-name`} className={fieldLabelClass}>Variant name</label>
              <input id={`${id}-name`} name='variantName' value={form.variantName} onChange={handleChange} maxLength={100} className={inputClass} />
              <p className='mt-1 text-[11px] text-ink-soft'>Write it as Color / Size, e.g. Chalk / 10.</p>
            </div>
            <div>
              <label htmlFor={`${id}-sku`} className={fieldLabelClass}>SKU</label>
              <input id={`${id}-sku`} name='sku' value={form.sku} onChange={handleChange} maxLength={64} className={`${inputClass} font-mono`} />
            </div>
          </div>
          <div className='mt-5'>
            <p className='mb-2 text-xs text-ink-soft'>
              Photos for this size only. Photos added for the whole color show here too.
            </p>
            <VariantImages variant={variant} />
          </div>
        </div>
      )}
    </li>
  )
}

// All variants of one color, folded under a header with the swatch and totals
const ColorGroup = ({ group, productId, currency, open, onToggle, onError }) => {
  const units = group.items.reduce((sum, { variant }) => sum + Number(variant.stock || 0), 0)
  const low = group.items.filter(({ variant }) => variant.stock > 0 && variant.stock <= LOW_STOCK).length
  const out = group.items.filter(({ variant }) => variant.stock <= 0).length
  const cover = group.items.find(({ variant }) => variant.images?.length)?.variant.images[0]
  const panelId = `variant-group-${group.key || 'none'}`

  return (
    <div className='border border-line bg-white'>
      <button
        type='button'
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className='flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-ivory/60 sm:px-5'
      >
        {group.color ? (
          <ColorSwatch name={group.color} className='size-8 ring-2 ring-white ring-offset-1 ring-offset-line' />
        ) : (
          <span className='grid size-8 place-items-center rounded-full bg-ivory text-ink-soft'>
            <FiLayers aria-hidden='true' className='size-4' />
          </span>
        )}
        <div className='min-w-0 flex-1'>
          <p className='font-display text-base font-semibold leading-tight'>{group.color || 'No color'}</p>
          <p className='mt-0.5 text-xs text-ink-soft'>
            {group.items.length} size{group.items.length === 1 ? '' : 's'} · {units} in stock
            {low > 0 && <span className='text-warn'> · {low} low</span>}
            {out > 0 && <span className='text-bad'> · {out} out</span>}
          </p>
        </div>
        <div className='hidden max-w-[45%] flex-wrap justify-end gap-1 md:flex'>
          {group.items.map(({ variant, size }) => (
            <span
              key={variant._id}
              title={`${size}: ${variant.stock} in stock`}
              className={`min-w-7 border px-1.5 py-0.5 text-center text-[11px] font-medium ${
                variant.stock <= 0 ? 'border-bad/25 text-bad line-through' : variant.stock <= LOW_STOCK ? 'border-warn/30 text-warn' : 'border-line text-ink'
              }`}
            >
              {size || '—'}
            </span>
          ))}
        </div>
        {cover && (
          <img src={resizedImage(cover.url, 80)} alt='' loading='lazy' className='hidden size-9 shrink-0 border border-line object-cover sm:block' />
        )}
        <FiChevronDown aria-hidden='true' className={`size-4 shrink-0 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div id={panelId} className='border-t border-line'>
          <ColorPhotos productId={productId} color={group.color} variants={group.items.map(item => item.variant)} />
          <div className={`hidden gap-4 bg-ivory/70 px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft lg:grid ${ROW_GRID}`}>
            <span>Size</span>
            <span>Price ({CURRENCY_SYMBOLS[currency]})</span>
            <span>Compare-at ({CURRENCY_SYMBOLS[currency]})</span>
            <span>Stock</span>
            <span className='text-right'>Actions</span>
          </div>
          <ul className='divide-y divide-line'>
            {group.items.map(({ variant, size }) => (
              <VariantRow
                key={`${variant._id}-${variant.updatedAt}`}
                variant={variant}
                size={size}
                currency={currency}
                onError={onError}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

const StatTile = ({ label, value, tone = 'text-ink' }) => (
  <div className='bg-white px-4 py-3'>
    <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>{label}</p>
    <p className={`mt-1 font-display text-xl font-semibold tabular-nums ${tone}`}>{value}</p>
  </div>
)

const VariantTable = ({ variants, productId }) => {
  const [error, setError] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [query, setQuery] = useState('')
  const [closed, setClosed] = useState(() => new Set())

  const search = query.trim().toLowerCase()
  const shown = search
    ? variants.filter(variant => `${variant.variantName} ${variant.sku}`.toLowerCase().includes(search))
    : variants
  const groups = groupByColor(shown)

  const units = variants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0)
  const low = variants.filter(variant => variant.stock > 0 && variant.stock <= LOW_STOCK).length
  const out = variants.filter(variant => variant.stock <= 0).length
  const colorCount = new Set(variants.map(variant => splitName(variant.variantName).color.toLowerCase()).filter(Boolean)).size

  const allOpen = groups.every(group => !closed.has(group.key))

  const toggleGroup = key =>
    setClosed(current => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  return (
    <section className='border border-line bg-white'>
      <header className='flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6'>
        <div className='flex items-center gap-3'>
          <span className='grid size-10 place-items-center bg-clay/10 text-clay'>
            <FiLayers aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h3 className='font-display text-lg font-semibold tracking-[-0.02em]'>Current variants</h3>
            <p className='text-sm text-ink-soft'>
              {variants.length} variant{variants.length === 1 ? '' : 's'}
              {colorCount > 0 && ` in ${colorCount} color${colorCount === 1 ? '' : 's'}`}
            </p>
          </div>
        </div>
        {variants.length > 0 && <CurrencySelect id='table-currency' value={currency} onChange={setCurrency} />}
      </header>

      {variants.length === 0 ? (
        <div className='px-6 py-14 text-center'>
          <FiLayers aria-hidden='true' className='mx-auto size-8 text-ink-soft/50' />
          <p className='mt-3 text-sm font-medium'>No variants yet</p>
          <p className='mt-1 text-sm text-ink-soft'>Pick colors and sizes above, then generate and save them.</p>
        </div>
      ) : (
        <div className='grid gap-5 p-3 sm:p-6'>
          <div className='grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4'>
            <StatTile label='Variants' value={variants.length} />
            <StatTile label='Units in stock' value={units} />
            <StatTile label={`Low stock (≤${LOW_STOCK})`} value={low} tone={low ? 'text-warn' : 'text-ink'} />
            <StatTile label='Out of stock' value={out} tone={out ? 'text-bad' : 'text-ink'} />
          </div>

          <div className='flex flex-wrap items-center gap-3'>
            <div className='relative min-w-[200px] flex-1'>
              <FiSearch aria-hidden='true' className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft' />
              <label htmlFor='variant-search' className='sr-only'>Search variants</label>
              <input
                id='variant-search'
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder='Search by color, size or SKU'
                className='h-10 w-full border border-line bg-white pl-9 pr-9 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'
              />
              {query && (
                <button
                  type='button'
                  onClick={() => setQuery('')}
                  aria-label='Clear search'
                  className='absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center text-ink-soft hover:text-ink'
                >
                  <FiX aria-hidden='true' className='size-4' />
                </button>
              )}
            </div>
            {groups.length > 1 && (
              <button
                type='button'
                onClick={() => setClosed(allOpen ? new Set(groups.map(group => group.key)) : new Set())}
                className='h-10 border border-line px-3 text-sm font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink'
              >
                {allOpen ? 'Collapse all' : 'Expand all'}
              </button>
            )}
          </div>

          {error && (
            <p role='alert' className='border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{error}</p>
          )}

          {groups.length === 0 ? (
            <p className='border border-dashed border-line px-4 py-10 text-center text-sm text-ink-soft'>
              No variants match “{query.trim()}”.
            </p>
          ) : (
            <div className='grid gap-4'>
              {groups.map(group => (
                <ColorGroup
                  key={group.key}
                  group={group}
                  productId={productId}
                  currency={currency}
                  open={!closed.has(group.key)}
                  onToggle={() => toggleGroup(group.key)}
                  onError={setError}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default VariantTable
