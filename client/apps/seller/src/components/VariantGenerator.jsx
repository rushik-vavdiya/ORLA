import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { FiPlus, FiTrash2, FiZap } from 'react-icons/fi'
import { createVariantThunk } from '@shared/redux/thunks/variants.thunk.js'
import Pagination from '@shared/components/panel/Pagination.jsx'
import usePagedRows from '@shared/components/panel/usePagedRows.js'
import {
  makeCombinations,
  makeSku,
  makeVariantName,
  splitValues,
  toPaise,
  toRupees
} from '../utils/variants.js'

const MAX_OPTIONS = 3

const inputClass =
  'h-11 w-full border border-line bg-white px-3 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

const smallInputClass =
  'h-10 w-full min-w-[90px] border border-line bg-white px-2.5 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

const labelClass = 'mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'

const thClass = 'px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'

// Turns options (Size: S, M / Color: Red, Blue) into every combination with an automatic name and SKU
const VariantGenerator = ({ product, variants }) => {
  const dispatch = useDispatch()

  const [options, setOptions] = useState([
    { name: 'Size', values: '' },
    { name: 'Color', values: '' }
  ])
  const [defaults, setDefaults] = useState({
    price: toRupees(product.pricePaise),
    comparePrice: toRupees(product.compareAtPricePaise),
    stock: '10'
  })
  const [rows, setRows] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const { pageRows, setPage, pagination } = usePagedRows(rows)

  const skuBase = product.sku || product.slug

  const updateOption = (index, field, value) => {
    setOptions(current =>
      current.map((option, i) => (i === index ? { ...option, [field]: value } : option))
    )
  }

  const updateRow = (name, field, value) => {
    setRows(current => current.map(row => (row.name === name ? { ...row, [field]: value } : row)))
  }

  const handleGenerate = () => {
    setError('')
    setSuccess('')

    const filled = options.filter(option => splitValues(option.values).length > 0)

    if (filled.length === 0) {
      setError('Add at least one option with values, for example Size: S, M, L')
      return
    }

    const combinations = makeCombinations(filled.map(option => splitValues(option.values)))
    const existingNames = variants.map(variant => variant.variantName.toLowerCase())
    const usedSkus = new Set(variants.map(variant => variant.sku))

    const newRows = combinations.map(values => {
      const name = makeVariantName(values)

      // Keep every SKU different from the ones already used
      let sku = makeSku(skuBase, values)
      while (usedSkus.has(sku)) sku = `${sku.slice(0, 60)}-2`
      usedSkus.add(sku)

      return {
        name,
        sku,
        price: defaults.price,
        comparePrice: defaults.comparePrice,
        stock: defaults.stock,
        exists: existingNames.includes(name.toLowerCase())
      }
    })

    setRows(newRows)
    setPage(1)
  }

  const handleSave = async () => {
    setError('')
    setSuccess('')
    setSaving(true)

    const toSave = rows.filter(row => !row.exists)
    const saved = []

    for (const row of toSave) {
      const result = await dispatch(
        createVariantThunk({
          productId: product._id,
          variantName: row.name,
          sku: row.sku,
          price: toPaise(row.price),
          comparablePrice: toPaise(row.comparePrice),
          stock: Number(row.stock)
        })
      )

      if (result.error) {
        setError(`"${row.name}" could not be saved: ${result.payload}`)
        break
      }

      saved.push(row.name)
    }

    setSaving(false)

    if (saved.length > 0) {
      setSuccess(`${saved.length} variant${saved.length === 1 ? '' : 's'} added.`)
      // Keep the rows that did not save so they can be fixed and saved again
      setRows(current => current.filter(row => row.exists || !saved.includes(row.name)))
    }
  }

  const newCount = rows.filter(row => !row.exists).length

  return (
    <section className='border border-line bg-white p-5 sm:p-6'>
      <div className='flex items-start gap-4'>
        <span className='grid size-11 shrink-0 place-items-center bg-clay/10 text-clay'>
          <FiZap aria-hidden='true' className='size-5' />
        </span>
        <div>
          <h3 className='font-display text-lg font-semibold tracking-[-0.02em]'>Add variants</h3>
          <p className='text-sm text-ink-soft'>
            Type your options and we create every combination, with a name and SKU for each.
          </p>
        </div>
      </div>

      <div className='mt-6 grid gap-3'>
        {options.map((option, index) => (
          <div key={index} className='grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end'>
            <div>
              <label htmlFor={`option-name-${index}`} className={labelClass}>Option</label>
              <input
                id={`option-name-${index}`}
                value={option.name}
                onChange={event => updateOption(index, 'name', event.target.value)}
                placeholder='e.g. Size'
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`option-values-${index}`} className={labelClass}>Values (separate with commas)</label>
              <input
                id={`option-values-${index}`}
                value={option.values}
                onChange={event => updateOption(index, 'values', event.target.value)}
                placeholder='e.g. S, M, L'
                className={inputClass}
              />
            </div>
            <button
              type='button'
              onClick={() => setOptions(current => current.filter((_, i) => i !== index))}
              disabled={options.length === 1}
              aria-label={`Remove option ${index + 1}`}
              className='grid size-11 place-items-center border border-line text-ink-soft transition-colors hover:border-bad hover:text-bad disabled:cursor-not-allowed disabled:opacity-40'
            >
              <FiTrash2 aria-hidden='true' className='size-4' />
            </button>
          </div>
        ))}

        {options.length < MAX_OPTIONS && (
          <button
            type='button'
            onClick={() => setOptions(current => [...current, { name: '', values: '' }])}
            className='inline-flex w-fit items-center gap-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink'
          >
            <FiPlus aria-hidden='true' className='size-4' />
            Add another option
          </button>
        )}
      </div>

      <div className='mt-6 grid gap-4 border-t border-line pt-6 sm:grid-cols-3'>
        <div>
          <label htmlFor='default-price' className={labelClass}>Price (₹)</label>
          <input id='default-price' type='number' min='0' step='0.01' value={defaults.price} onChange={event => setDefaults(current => ({ ...current, price: event.target.value }))} className={inputClass} />
        </div>
        <div>
          <label htmlFor='default-compare' className={labelClass}>Compare-at (₹)</label>
          <input id='default-compare' type='number' min='0' step='0.01' value={defaults.comparePrice} onChange={event => setDefaults(current => ({ ...current, comparePrice: event.target.value }))} className={inputClass} />
        </div>
        <div>
          <label htmlFor='default-stock' className={labelClass}>Stock for each</label>
          <input id='default-stock' type='number' min='0' step='1' value={defaults.stock} onChange={event => setDefaults(current => ({ ...current, stock: event.target.value }))} className={inputClass} />
        </div>
      </div>

      <button
        type='button'
        onClick={handleGenerate}
        className='mt-6 inline-flex min-h-12 items-center gap-2 bg-ink px-6 text-sm font-medium text-ivory transition-colors hover:bg-clay'
      >
        <FiZap aria-hidden='true' className='size-4' />
        Generate combinations
      </button>

      {error && (
        <p role='alert' className='mt-5 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{error}</p>
      )}
      {success && (
        <p role='status' className='mt-5 border border-ok/30 bg-ok/5 px-4 py-3 text-sm text-ok'>{success}</p>
      )}

      {rows.length > 0 && (
        <div className='mt-6'>
          <p className='mb-3 text-sm text-ink-soft'>
            {rows.length} combination{rows.length === 1 ? '' : 's'}. Change a price, stock or SKU if you need to, then save.
          </p>

          <div className='table-wrap overflow-x-auto border border-line'>
            <table className='stack-table w-full min-w-[640px] text-left text-sm'>
              <thead className='border-b border-line bg-ivory/70'>
                <tr>
                  <th className={thClass}>Variant</th>
                  <th className={thClass}>SKU</th>
                  <th className={thClass}>Price (₹)</th>
                  <th className={thClass}>Compare (₹)</th>
                  <th className={thClass}>Stock</th>
                  <th className={thClass}><span className='sr-only'>Remove</span></th>
                </tr>
              </thead>
              <tbody className='divide-y divide-line'>
                {pageRows.map(row => (
                  <tr key={row.name} className={row.exists ? 'bg-ivory/60 text-ink-soft' : ''}>
                    <td data-label='Variant' className='px-3 py-2.5 font-medium'>
                      {row.name}
                      {row.exists && <span className='ml-2 text-xs font-normal'>Already added</span>}
                    </td>
                    <td data-label='SKU' className='px-3 py-2.5'>
                      <input value={row.sku} onChange={event => updateRow(row.name, 'sku', event.target.value)} disabled={row.exists} aria-label={`SKU for ${row.name}`} maxLength={64} className={smallInputClass} />
                    </td>
                    <td data-label='Price (₹)' className='px-3 py-2.5'>
                      <input type='number' min='0' step='0.01' value={row.price} onChange={event => updateRow(row.name, 'price', event.target.value)} disabled={row.exists} aria-label={`Price for ${row.name}`} className={smallInputClass} />
                    </td>
                    <td data-label='Compare (₹)' className='px-3 py-2.5'>
                      <input type='number' min='0' step='0.01' value={row.comparePrice} onChange={event => updateRow(row.name, 'comparePrice', event.target.value)} disabled={row.exists} aria-label={`Compare price for ${row.name}`} className={smallInputClass} />
                    </td>
                    <td data-label='Stock' className='px-3 py-2.5'>
                      <input type='number' min='0' step='1' value={row.stock} onChange={event => updateRow(row.name, 'stock', event.target.value)} disabled={row.exists} aria-label={`Stock for ${row.name}`} className={smallInputClass} />
                    </td>
                    <td data-label='' className='px-3 py-2.5 text-right'>
                      <button
                        type='button'
                        onClick={() => setRows(current => current.filter(item => item.name !== row.name))}
                        aria-label={`Remove ${row.name}`}
                        className='text-ink-soft transition-colors hover:text-bad'
                      >
                        <FiTrash2 aria-hidden='true' className='size-4' />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination {...pagination} />
          </div>

          <button
            type='button'
            onClick={handleSave}
            disabled={saving || newCount === 0}
            className='mt-5 min-h-12 bg-ink px-8 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-60'
          >
            {saving ? 'Saving…' : `Save ${newCount} variant${newCount === 1 ? '' : 's'}`}
          </button>
        </div>
      )}
    </section>
  )
}

export default VariantGenerator
