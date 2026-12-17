import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { FiDroplet, FiMaximize2, FiPlus, FiTag, FiTrash2, FiZap } from 'react-icons/fi'
import { createVariantThunk } from '@shared/redux/thunks/variants.thunk.js'
import Pagination from '@shared/components/panel/Pagination.jsx'
import usePagedRows from '@shared/components/panel/usePagedRows.js'
import { CURRENCY_SYMBOLS, convertAmount, fromPaise, toPaise } from '@shared/utils/formatPrice.js'
import { makeCombinations, makeSku, makeVariantName } from '../utils/variants.js'
import { optionKind } from '../utils/optionPresets.js'
import ColorSwatch from './ColorSwatch.jsx'
import CurrencySelect from './CurrencySelect.jsx'
import OptionValuePicker from './OptionValuePicker.jsx'

const MAX_OPTIONS = 3

// Quick "add option" buttons, shown when that option is not on the list yet
const OPTION_SUGGESTIONS = ['Color', 'Size', 'Material']

const KIND_ORDER = { color: 0, size: 1, custom: 2 }

const KIND_ICON = { color: FiDroplet, size: FiMaximize2, custom: FiTag }

// "color", 3 -> "colors" (already plural names stay as they are)
const plural = (word, count) => (count === 1 || /s$/.test(word) ? word : `${word}s`)

// Small numbered heading for each step of the form
const StepTitle = ({ step, title, hint }) => (
  <div className='mb-4 flex items-baseline gap-3'>
    <span className='grid size-6 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-semibold text-ivory'>{step}</span>
    <div>
      <h4 className='text-sm font-semibold text-ink'>{title}</h4>
      {hint && <p className='mt-0.5 text-xs text-ink-soft'>{hint}</p>}
    </div>
  </div>
)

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
    { name: 'Color', values: [] },
    { name: 'Size', values: [] }
  ])
  const [currency, setCurrency] = useState('INR') // what the price fields are typed in
  const [defaults, setDefaults] = useState({
    price: fromPaise(product.pricePaise),
    comparePrice: fromPaise(product.compareAtPricePaise),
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

  const changeCurrency = next => {
    const convert = item => ({
      ...item,
      price: convertAmount(item.price, currency, next, product.pricePaise),
      comparePrice: convertAmount(item.comparePrice, currency, next, product.compareAtPricePaise)
    })

    setDefaults(convert)
    setRows(current => current.map(convert))
    setCurrency(next)
  }

  const handleGenerate = () => {
    setError('')
    setSuccess('')

    // Color goes first, then Size: the shop reads variant names as "Color / Size"
    const filled = options
      .filter(option => option.values.length > 0)
      .sort((a, b) => KIND_ORDER[optionKind(a.name)] - KIND_ORDER[optionKind(b.name)])
    const colorIndex = filled.findIndex(option => optionKind(option.name) === 'color')

    if (filled.length === 0) {
      setError('Pick at least one size or color value, then generate combinations')
      return
    }

    const combinations = makeCombinations(filled.map(option => option.values))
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
        color: colorIndex === -1 ? '' : values[colorIndex],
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
          price: toPaise(row.price, currency, product.pricePaise),
          comparablePrice: toPaise(row.comparePrice, currency, product.compareAtPricePaise),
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

  const filledOptions = options.filter(option => option.values.length > 0)
  const comboCount = filledOptions.reduce((total, option) => total * option.values.length, filledOptions.length ? 1 : 0)
  const usedKinds = new Set(options.map(option => option.name.trim().toLowerCase()))
  const suggestions = OPTION_SUGGESTIONS.filter(name => {
    const kind = optionKind(name)
    return kind === 'custom'
      ? !usedKinds.has(name.toLowerCase())
      : !options.some(option => optionKind(option.name) === kind)
  })

  const addOption = name => setOptions(current => [...current, { name, values: [] }])

  return (
    <section className='border border-line bg-white p-5 sm:p-6'>
      <div className='flex items-start gap-4'>
        <span className='grid size-11 shrink-0 place-items-center bg-clay/10 text-clay'>
          <FiZap aria-hidden='true' className='size-5' />
        </span>
        <div>
          <h3 className='font-display text-lg font-semibold tracking-[-0.02em]'>Add variants</h3>
          <p className='text-sm text-ink-soft'>
            Pick colors and sizes (or add your own), then we create every combination with a name and SKU.
          </p>
        </div>
      </div>

      <div className='mt-7'>
        <StepTitle step='1' title='Choose options' hint='Tap colors and sizes to pick them. You can rename an option or add your own values.' />

        <div className='grid gap-4'>
          {options.map((option, index) => {
            const kind = optionKind(option.name)
            const Icon = KIND_ICON[kind]
            return (
              <div key={index} className='border border-line'>
                <div className='flex items-center gap-3 border-b border-line bg-ivory/50 px-3 py-2.5 sm:px-4'>
                  <span className={`grid size-8 shrink-0 place-items-center ${kind === 'custom' ? 'bg-white text-ink-soft' : 'bg-clay/10 text-clay'}`}>
                    <Icon aria-hidden='true' className='size-4' />
                  </span>
                  <label htmlFor={`option-name-${index}`} className='sr-only'>Option {index + 1} name</label>
                  <input
                    id={`option-name-${index}`}
                    value={option.name}
                    onChange={event => updateOption(index, 'name', event.target.value)}
                    placeholder='Option name, e.g. Material'
                    className='h-9 min-w-0 flex-1 border border-transparent bg-transparent px-2 text-sm font-semibold outline-none transition hover:border-line focus:border-clay focus:bg-white focus:ring-1 focus:ring-clay'
                  />
                  <span className='hidden shrink-0 text-xs text-ink-soft sm:inline'>
                    {option.values.length ? `${option.values.length} picked` : 'None picked'}
                  </span>
                  <button
                    type='button'
                    onClick={() => setOptions(current => current.filter((_, i) => i !== index))}
                    disabled={options.length === 1}
                    aria-label={`Remove option ${option.name || index + 1}`}
                    title='Remove option'
                    className='grid size-9 shrink-0 place-items-center border border-line bg-white text-ink-soft transition-colors hover:border-bad hover:text-bad disabled:cursor-not-allowed disabled:opacity-40'
                  >
                    <FiTrash2 aria-hidden='true' className='size-4' />
                  </button>
                </div>
                <div className='p-3 sm:p-4'>
                  <OptionValuePicker
                    id={`option-values-${index}`}
                    optionName={option.name}
                    values={option.values}
                    onChange={next => updateOption(index, 'values', next)}
                  />
                </div>
              </div>
            )
          })}
        </div>

        {options.length < MAX_OPTIONS && (
          <div className='mt-4 flex flex-wrap items-center gap-2'>
            <span className='mr-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>Add option</span>
            {suggestions.map(name => (
              <button
                key={name}
                type='button'
                onClick={() => addOption(name)}
                className='inline-flex h-9 items-center gap-1.5 border border-line bg-white px-3 text-sm font-medium transition-colors hover:border-ink'
              >
                <FiPlus aria-hidden='true' className='size-3.5' />
                {name}
              </button>
            ))}
            <button
              type='button'
              onClick={() => addOption('')}
              className='inline-flex h-9 items-center gap-1.5 border border-dashed border-line px-3 text-sm font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink'
            >
              <FiPlus aria-hidden='true' className='size-3.5' />
              Custom
            </button>
          </div>
        )}
      </div>

      <div className='mt-8 border-t border-line pt-6'>
        <StepTitle step='2' title='Price and stock' hint='Every new variant starts with these. You can change each one before saving.' />
        <CurrencySelect id='generator-currency' value={currency} onChange={changeCurrency} />

        <div className='mt-4 grid gap-4 sm:grid-cols-3'>
          <div>
            <label htmlFor='default-price' className={labelClass}>Price ({CURRENCY_SYMBOLS[currency]})</label>
            <input id='default-price' type='number' min='0' step='0.01' value={defaults.price} onChange={event => setDefaults(current => ({ ...current, price: event.target.value }))} className={inputClass} />
          </div>
          <div>
            <label htmlFor='default-compare' className={labelClass}>Compare-at ({CURRENCY_SYMBOLS[currency]})</label>
            <input id='default-compare' type='number' min='0' step='0.01' value={defaults.comparePrice} onChange={event => setDefaults(current => ({ ...current, comparePrice: event.target.value }))} className={inputClass} />
          </div>
          <div>
            <label htmlFor='default-stock' className={labelClass}>Stock for each</label>
            <input id='default-stock' type='number' min='0' step='1' value={defaults.stock} onChange={event => setDefaults(current => ({ ...current, stock: event.target.value }))} className={inputClass} />
          </div>
        </div>
      </div>

      <div className='mt-8 flex flex-col gap-4 border border-line bg-ivory/60 p-4 sm:flex-row sm:items-center sm:justify-between'>
        <div className='min-w-0'>
          <p className='text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>Will create</p>
          <p className='mt-1 text-sm text-ink'>
            {filledOptions.length === 0 ? (
              'Pick at least one value above'
            ) : (
              <>
                {filledOptions.map((option, i) => (
                  <span key={i}>
                    {i > 0 && <span className='mx-1.5 text-ink-soft'>×</span>}
                    {option.values.length} {plural((option.name || 'value').toLowerCase(), option.values.length)}
                  </span>
                ))}
                <span className='mx-1.5 text-ink-soft'>=</span>
                <strong className='font-semibold'>{comboCount} variant{comboCount === 1 ? '' : 's'}</strong>
              </>
            )}
          </p>
        </div>
        <button
          type='button'
          onClick={handleGenerate}
          disabled={comboCount === 0}
          className='inline-flex min-h-12 shrink-0 items-center justify-center gap-2 bg-ink px-6 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
        >
          <FiZap aria-hidden='true' className='size-4' />
          Generate combinations
        </button>
      </div>

      {error && (
        <p role='alert' className='mt-5 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{error}</p>
      )}
      {success && (
        <p role='status' className='mt-5 border border-ok/30 bg-ok/5 px-4 py-3 text-sm text-ok'>{success}</p>
      )}

      {rows.length > 0 && (
        <div className='mt-8 border-t border-line pt-6'>
          <StepTitle step='3' title='Review and save' />
          <p className='mb-3 text-sm text-ink-soft'>
            {rows.length} combination{rows.length === 1 ? '' : 's'}. Change a price, stock or SKU if you need to, then save.
          </p>

          <div className='table-wrap overflow-x-auto border border-line'>
            <table className='stack-table w-full min-w-[640px] text-left text-sm'>
              <thead className='border-b border-line bg-ivory/70'>
                <tr>
                  <th className={thClass}>Variant</th>
                  <th className={thClass}>SKU</th>
                  <th className={thClass}>Price ({CURRENCY_SYMBOLS[currency]})</th>
                  <th className={thClass}>Compare ({CURRENCY_SYMBOLS[currency]})</th>
                  <th className={thClass}>Stock</th>
                  <th className={thClass}><span className='sr-only'>Remove</span></th>
                </tr>
              </thead>
              <tbody className='divide-y divide-line'>
                {pageRows.map(row => (
                  <tr key={row.name} className={row.exists ? 'bg-ivory/60 text-ink-soft' : ''}>
                    <td data-label='Variant' className='px-3 py-2.5 font-medium'>
                      <span className='inline-flex items-center gap-2'>
                        {row.color && <ColorSwatch name={row.color} />}
                        {row.name}
                      </span>
                      {row.exists && <span className='ml-2 text-xs font-normal'>Already added</span>}
                    </td>
                    <td data-label='SKU' className='px-3 py-2.5'>
                      <input value={row.sku} onChange={event => updateRow(row.name, 'sku', event.target.value)} disabled={row.exists} aria-label={`SKU for ${row.name}`} maxLength={64} className={smallInputClass} />
                    </td>
                    <td data-label={`Price (${CURRENCY_SYMBOLS[currency]})`} className='px-3 py-2.5'>
                      <input type='number' min='0' step='0.01' value={row.price} onChange={event => updateRow(row.name, 'price', event.target.value)} disabled={row.exists} aria-label={`Price for ${row.name}`} className={smallInputClass} />
                    </td>
                    <td data-label={`Compare (${CURRENCY_SYMBOLS[currency]})`} className='px-3 py-2.5'>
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
