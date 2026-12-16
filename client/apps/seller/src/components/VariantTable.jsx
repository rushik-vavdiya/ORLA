import { resizedImage } from '@shared/utils/image.js'
import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { FiImage, FiLayers } from 'react-icons/fi'
import {
  deleteVariantThunk,
  updateVariantThunk
} from '@shared/redux/thunks/variants.thunk.js'
import VariantImages from './VariantImages.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import usePagedRows from '@shared/components/panel/usePagedRows.js'
import { CURRENCY_SYMBOLS, convertAmount, fromPaise, toPaise } from '@shared/utils/formatPrice.js'
import CurrencySelect from './CurrencySelect.jsx'

const inputClass =
  'h-10 w-full min-w-[90px] border border-line bg-white px-2.5 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

const thClass = 'px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'

// One editable row: change the fields, then press Save
const VariantRow = ({ variant, currency, hidden, onError }) => {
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
  const [showImages, setShowImages] = useState(false)
  const images = variant.images || []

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

  const handleChange = event => {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value }))
  }

  const changed =
    form.variantName !== variant.variantName ||
    form.sku !== variant.sku ||
    price !== variant.price ||
    comparablePrice !== variant.comparablePrice ||
    Number(form.stock) !== variant.stock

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
          stock: Number(form.stock)
        }
      })
    )

    setBusy(false)
    if (result.error) onError(result.payload || 'Could not save the variant')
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

  return (
    <>
    <tr hidden={hidden}>
      <td data-label='Images' className='px-3 py-2.5'>
        <button
          type='button'
          onClick={() => setShowImages(open => !open)}
          aria-expanded={showImages}
          aria-label={`Images of ${variant.variantName} (${images.length})`}
          className={`relative grid size-11 place-items-center border bg-stone transition-colors hover:border-clay ${showImages ? 'border-clay' : 'border-line'}`}
        >
          {images[0] ? (
            <img loading='lazy' decoding='async' src={resizedImage(images[0].url, 120)} alt='' className='size-full object-cover' />
          ) : (
            <FiImage aria-hidden='true' className='size-5 text-ink-soft' />
          )}
          <span className='absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-ink px-1 text-center text-[10px] font-semibold leading-5 text-white'>
            {images.length || '+'}
          </span>
        </button>
      </td>
      <td data-label='Variant' className='px-3 py-2.5'>
        <input name='variantName' value={form.variantName} onChange={handleChange} aria-label='Variant name' maxLength={100} className={`${inputClass} min-w-[140px]`} />
      </td>
      <td data-label='SKU' className='px-3 py-2.5'>
        <input name='sku' value={form.sku} onChange={handleChange} aria-label='SKU' maxLength={64} className={inputClass} />
      </td>
      <td data-label={`Price (${CURRENCY_SYMBOLS[currency]})`} className='px-3 py-2.5'>
        <input name='price' type='number' min='0' step='0.01' value={form.price} onChange={handleChange} aria-label='Price' className={inputClass} />
      </td>
      <td data-label={`Compare (${CURRENCY_SYMBOLS[currency]})`} className='px-3 py-2.5'>
        <input name='comparePrice' type='number' min='0' step='0.01' value={form.comparePrice} onChange={handleChange} aria-label='Compare-at price' className={inputClass} />
      </td>
      <td data-label='Stock' className='px-3 py-2.5'>
        <input name='stock' type='number' min='0' step='1' value={form.stock} onChange={handleChange} aria-label='Stock' className={inputClass} />
      </td>
      <td data-label='' className='px-3 py-2.5'>
        <div className='flex justify-end gap-2'>
          <button
            type='button'
            onClick={handleSave}
            disabled={!changed || busy}
            className='border border-ok/30 px-3 py-2 text-xs font-semibold tracking-wide text-ok transition-colors hover:border-ok hover:bg-ok hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ok'
          >
            Save
          </button>
          <button
            type='button'
            onClick={handleDelete}
            disabled={busy}
            className='border border-bad/30 px-3 py-2 text-xs font-semibold tracking-wide text-bad transition-colors hover:border-bad hover:bg-bad hover:text-white disabled:cursor-not-allowed disabled:opacity-40'
          >
            Delete
          </button>
        </div>
        {confirmDialog}
      </td>
    </tr>
    {showImages && (
      <tr hidden={hidden}>
        <td data-label='' colSpan={7} className='bg-ivory/50 px-3 py-4'>
          <VariantImages variant={variant} />
        </td>
      </tr>
    )}
    </>
  )
}

const VariantTable = ({ variants }) => {
  const [error, setError] = useState('')
  const [currency, setCurrency] = useState('INR')
  const { isOnPage, pagination } = usePagedRows(variants)

  return (
    <section className='overflow-hidden border border-line bg-white'>
      <header className='flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6'>
        <div className='flex items-center gap-3'>
          <FiLayers aria-hidden='true' className='size-5 text-clay' />
          <h3 className='font-display text-lg font-semibold tracking-[-0.02em]'>Current variants</h3>
        </div>
        <p className='text-sm text-ink-soft'>{variants.length} total</p>
      </header>

      {variants.length > 0 && (
        <div className='border-b border-line px-5 py-3 sm:px-6'>
          <CurrencySelect id='table-currency' value={currency} onChange={setCurrency} />
        </div>
      )}

      {error && <p className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>{error}</p>}

      {variants.length === 0 ? (
        <p className='px-6 py-12 text-center text-sm text-ink-soft'>
          No variants yet. Use the form above to add your first ones.
        </p>
      ) : (
        <div className='table-wrap overflow-x-auto'>
          <table className='stack-table w-full min-w-[820px] text-left text-sm'>
            <thead className='border-b border-line bg-ivory/70'>
              <tr>
                <th className={thClass}>Images</th>
                <th className={thClass}>Variant</th>
                <th className={thClass}>SKU</th>
                <th className={thClass}>Price ({CURRENCY_SYMBOLS[currency]})</th>
                <th className={thClass}>Compare ({CURRENCY_SYMBOLS[currency]})</th>
                <th className={thClass}>Stock</th>
                <th className={`${thClass} text-right`}>Action</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-line'>
              {variants.map((variant, index) => (
                <VariantRow key={`${variant._id}-${variant.updatedAt}`} variant={variant} currency={currency} hidden={!isOnPage(index)} onError={setError} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.total > 0 && <Pagination {...pagination} />}
    </section>
  )
}

export default VariantTable
