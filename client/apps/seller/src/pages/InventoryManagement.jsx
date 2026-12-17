import { resizedImage } from '@shared/utils/image.js'
import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiAlertCircle, FiBox, FiChevronDown, FiEdit2, FiLayers, FiMinus, FiPackage, FiPlus } from 'react-icons/fi'
import {
  getSellerProductsThunk,
  updateProductThunk
} from '@shared/redux/thunks/products.thunk.js'
import { updateVariantThunk } from '@shared/redux/thunks/variants.thunk.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import ColorSwatch from '../components/ColorSwatch.jsx'
import { LOW_STOCK, groupByColor, stockState } from '../utils/variants.js'

const PAGE_SIZE = 10

const FILTERS = [
  { value: '', label: 'All products' },
  { value: 'low', label: 'Low stock', countKey: 'low', tone: 'text-warn' },
  { value: 'out', label: 'Out of stock', countKey: 'out', tone: 'text-bad' }
]

// "12" -> 12, anything that is not a whole number of 0 or more -> null
const parseStock = text => {
  const value = Number(text)
  return String(text).trim() !== '' && Number.isSafeInteger(value) && value >= 0 ? value : null
}

// [−] [ 12 ] [+]  A stock field with step buttons
const Stepper = ({ id, label, value, onChange, disabled, invalid, changed }) => {
  const number = parseStock(value)
  const step = delta => onChange(String(Math.max(0, (number ?? 0) + delta)))
  const buttonClass =
    'grid w-8 shrink-0 place-items-center text-ink-soft transition-colors hover:bg-ivory hover:text-ink disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div
      className={`flex h-9 items-stretch border bg-white transition focus-within:border-clay focus-within:ring-1 focus-within:ring-clay ${
        invalid ? 'border-bad' : changed ? 'border-clay' : 'border-line'
      }`}
    >
      <button type='button' onClick={() => step(-1)} disabled={disabled || !number} aria-label={`One less ${label}`} className={buttonClass}>
        <FiMinus aria-hidden='true' className='size-3.5' />
      </button>
      <label htmlFor={id} className='sr-only'>Stock for {label}</label>
      <input
        id={id}
        type='number'
        inputMode='numeric'
        min='0'
        step='1'
        value={value}
        onChange={event => onChange(event.target.value)}
        disabled={disabled}
        aria-invalid={invalid}
        className='w-full min-w-0 border-x border-line bg-transparent text-center text-sm font-medium tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
      />
      <button type='button' onClick={() => step(1)} disabled={disabled} aria-label={`One more ${label}`} className={buttonClass}>
        <FiPlus aria-hidden='true' className='size-3.5' />
      </button>
    </div>
  )
}

const chipClass = 'border px-1.5 py-px text-[10px] font-semibold uppercase tracking-[0.08em]'

// "1 out of stock" / "3 low" for sizes; "Out of stock" / "Low stock" for a product without sizes
const StatusChip = ({ low, out, hasVariants }) => {
  if (!out && !low) return <span className={`${chipClass} border-ok/25 bg-ok/5 text-ok`}>In stock</span>

  return (
    <>
      {out > 0 && (
        <span className={`${chipClass} border-bad/25 bg-bad/5 text-bad`}>{hasVariants ? `${out} out of stock` : 'Out of stock'}</span>
      )}
      {low > 0 && (
        <span className={`${chipClass} border-warn/30 bg-warn/5 text-warn`}>{hasVariants ? `${low} low` : 'Low stock'}</span>
      )}
    </>
  )
}

// One product: totals at a glance, stock by color and size when opened
const ProductStockCard = ({ product, startOpen, onSaved, onError }) => {
  const dispatch = useDispatch()
  const variants = product.variants || []
  const hasVariants = variants.length > 0
  const groups = hasVariants ? groupByColor(variants) : []
  const colorCount = groups.filter(group => group.color).length
  const image = product.images?.[0]

  const [open, setOpen] = useState(startOpen)
  const [drafts, setDrafts] = useState({}) // id -> typed stock
  const [saving, setSaving] = useState(false)

  const current = (id, saved) => (id in drafts ? drafts[id] : String(saved ?? 0))
  const setDraft = (id, saved, text) =>
    setDrafts(currentDrafts => {
      const next = { ...currentDrafts }
      if (parseStock(text) === saved) delete next[id]
      else next[id] = text
      return next
    })

  const changedIds = Object.keys(drafts)
  const invalid = changedIds.some(id => parseStock(drafts[id]) === null)

  // Totals use what is typed, so the seller sees the result before saving
  const stockOf = variant => parseStock(current(variant._id, variant.stock)) ?? variant.stock
  const productStock = hasVariants ? null : parseStock(current(product._id, product.stockQuantity)) ?? product.stockQuantity
  const units = hasVariants ? variants.reduce((sum, variant) => sum + stockOf(variant), 0) : productStock
  const low = hasVariants
    ? variants.filter(variant => stockOf(variant) > 0 && stockOf(variant) <= LOW_STOCK).length
    : Number(productStock > 0 && productStock <= LOW_STOCK)
  const out = hasVariants ? variants.filter(variant => stockOf(variant) <= 0).length : Number(productStock <= 0)

  const handleSave = async () => {
    if (invalid || changedIds.length === 0) return
    setSaving(true)
    onError('')

    const saved = []
    for (const id of changedIds) {
      const stock = parseStock(drafts[id])
      const result = hasVariants
        ? await dispatch(updateVariantThunk({ id, variantData: { stock } }))
        : await dispatch(updateProductThunk({ id, productData: { stockQuantity: stock } }))

      if (result.error) {
        onError(result.payload || 'Could not update stock')
        break
      }
      saved.push(id)
    }

    // Keep only what did not save, so it can be tried again
    setDrafts(currentDrafts => {
      const next = { ...currentDrafts }
      for (const id of saved) delete next[id]
      return next
    })
    setSaving(false)
    if (saved.length) onSaved()
  }

  return (
    <article className={`border bg-white transition-colors ${changedIds.length ? 'border-clay/50' : 'border-line'}`}>
      <header className='flex flex-wrap items-center gap-4 p-4 sm:p-5'>
        <div className='flex min-w-0 flex-1 items-center gap-4'>
          {image ? (
            <img src={resizedImage(image.url, 160)} alt='' loading='lazy' className='size-16 shrink-0 border border-line bg-stone object-cover' />
          ) : (
            <span aria-hidden='true' className='grid size-16 shrink-0 place-items-center border border-line bg-stone text-ink-soft'>
              <FiBox className='size-5' />
            </span>
          )}
          <div className='min-w-0'>
            <h3 className='truncate font-display text-base font-semibold leading-tight'>{product.title}</h3>
            <p className='mt-0.5 truncate text-xs text-ink-soft'>/{product.slug}</p>
            <div className='mt-2 flex flex-wrap items-center gap-2'>
              <StatusChip low={low} out={out} hasVariants={hasVariants} />
              <span className='text-xs text-ink-soft'>
                {hasVariants
                  ? `${variants.length} variant${variants.length === 1 ? '' : 's'}${colorCount ? ` · ${colorCount} color${colorCount === 1 ? '' : 's'}` : ''}`
                  : 'No variants'}
              </span>
            </div>
          </div>
        </div>

        <div className='flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end'>
          {hasVariants ? (
            <div className='text-right'>
              <p className='font-display text-2xl font-semibold leading-none tabular-nums'>{units}</p>
              <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>Units in stock</p>
            </div>
          ) : (
            <div className='flex items-end gap-2'>
              <div className='w-36'>
                <p className='mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>Units in stock</p>
                <Stepper
                  id={`stock-${product._id}`}
                  label={product.title}
                  value={current(product._id, product.stockQuantity)}
                  onChange={text => setDraft(product._id, product.stockQuantity, text)}
                  disabled={saving}
                  invalid={product._id in drafts && parseStock(drafts[product._id]) === null}
                  changed={product._id in drafts}
                />
              </div>
            </div>
          )}

          <div className='flex gap-2'>
            {hasVariants && (
              <Link
                to={`/seller/products/${product._id}/variants`}
                title='Manage variants'
                aria-label={`Manage variants of ${product.title}`}
                className='grid size-10 place-items-center border border-line text-ink-soft transition-colors hover:border-ink hover:text-ink'
              >
                <FiLayers aria-hidden='true' className='size-4' />
              </Link>
            )}
            <Link
              to={`/seller/products/${product._id}/edit`}
              title='Edit product'
              aria-label={`Edit ${product.title}`}
              className='grid size-10 place-items-center border border-line text-ink-soft transition-colors hover:border-ink hover:text-ink'
            >
              <FiEdit2 aria-hidden='true' className='size-4' />
            </Link>
          </div>
        </div>
      </header>

      {hasVariants && (
        <>
          {/* Colors at a glance; click to see every size */}
          <button
            type='button'
            onClick={() => setOpen(isOpen => !isOpen)}
            aria-expanded={open}
            className='flex w-full items-center gap-3 border-t border-line bg-ivory/40 px-4 py-2.5 text-left transition-colors hover:bg-ivory sm:px-5'
          >
            <span className='flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1.5'>
              {groups.map(group => {
                const total = group.items.reduce((sum, { variant }) => sum + stockOf(variant), 0)
                const groupOut = group.items.some(({ variant }) => stockOf(variant) <= 0)
                const groupLow = group.items.some(({ variant }) => stockOf(variant) > 0 && stockOf(variant) <= LOW_STOCK)
                return (
                  <span key={group.key} className='inline-flex items-center gap-1.5 text-xs'>
                    {group.color && <ColorSwatch name={group.color} className='size-3.5' />}
                    <span className='font-medium text-ink'>{group.color || 'Sizes'}</span>
                    <span className={`tabular-nums ${groupOut ? 'text-bad' : groupLow ? 'text-warn' : 'text-ink-soft'}`}>{total}</span>
                  </span>
                )
              })}
            </span>
            <span className='flex shrink-0 items-center gap-1.5 text-xs font-semibold text-ink-soft'>
              {open ? 'Hide sizes' : 'Stock by size'}
              <FiChevronDown aria-hidden='true' className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </span>
          </button>

          {open && (
            <div className='grid gap-4 border-t border-line p-4 sm:p-5'>
              {groups.map(group => {
                const total = group.items.reduce((sum, { variant }) => sum + stockOf(variant), 0)
                return (
                  <div key={group.key}>
                    <div className='mb-2 flex items-center gap-2'>
                      {group.color && <ColorSwatch name={group.color} className='size-4' />}
                      <p className='text-sm font-semibold'>{group.color || 'Sizes'}</p>
                      <p className='text-xs text-ink-soft'>· {total} units</p>
                    </div>
                    <div className='grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(132px,1fr))]'>
                      {group.items.map(({ variant, size }) => {
                        const text = current(variant._id, variant.stock)
                        const stock = stockOf(variant)
                        const status = stockState(stock)
                        const changed = variant._id in drafts
                        return (
                          <div
                            key={variant._id}
                            className={`border p-2 transition-colors ${changed ? 'border-clay/40 bg-clay/[0.04]' : 'border-line bg-white'}`}
                          >
                            <div className='mb-1.5 flex items-center justify-between gap-2'>
                              <span className='truncate text-sm font-semibold' title={variant.sku}>{size || variant.variantName}</span>
                              <span className={`inline-flex items-center gap-1 text-[10px] font-medium ${status.text}`}>
                                <span aria-hidden='true' className={`size-1.5 rounded-full ${status.dot}`} />
                                {stock <= 0 ? 'Out' : stock <= LOW_STOCK ? 'Low' : 'OK'}
                              </span>
                            </div>
                            <Stepper
                              id={`stock-${variant._id}`}
                              label={`${product.title} ${variant.variantName}`}
                              value={text}
                              onChange={next => setDraft(variant._id, variant.stock, next)}
                              disabled={saving}
                              invalid={changed && parseStock(text) === null}
                              changed={changed}
                            />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {changedIds.length > 0 && (
        <div className='flex flex-wrap items-center justify-between gap-3 border-t border-clay/30 bg-clay/[0.05] px-4 py-3 sm:px-5'>
          <p className='text-sm'>
            {invalid ? (
              <span className='inline-flex items-center gap-1.5 text-bad'>
                <FiAlertCircle aria-hidden='true' className='size-4' />
                Stock must be a whole number of 0 or more.
              </span>
            ) : (
              <>
                <strong className='font-semibold'>{changedIds.length}</strong> unsaved change{changedIds.length === 1 ? '' : 's'}
              </>
            )}
          </p>
          <div className='flex gap-2'>
            <button
              type='button'
              onClick={() => setDrafts({})}
              disabled={saving}
              className='h-9 px-3 text-sm font-medium text-ink-soft transition-colors hover:text-ink'
            >
              Discard
            </button>
            <button
              type='button'
              onClick={handleSave}
              disabled={saving || invalid}
              className='h-9 bg-ink px-4 text-sm font-semibold text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'
            >
              {saving ? 'Saving…' : 'Save stock'}
            </button>
          </div>
        </div>
      )}
    </article>
  )
}

const InventoryManagement = () => {
  const dispatch = useDispatch()
  const { products: stateProducts, pagination, stockSummary, loading, error } = useSelector(state => state.products)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const products = loaded && !error ? stateProducts : []

  const load = useCallback(
    () => dispatch(getSellerProductsThunk({ page, limit: PAGE_SIZE, search, stock: filter })),
    [dispatch, page, search, filter]
  )

  useEffect(() => {
    load().then(() => setLoaded(true))
  }, [load])

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [])

  const handleSaved = async () => {
    const refreshed = await load()
    if (refreshed.error) setMessage(refreshed.payload || 'Stock was saved, but inventory could not refresh')
  }

  const firstRow = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + products.length - 1

  return (
    <TablePanel
      icon={FiPackage}
      title='Inventory'
      description='See and update stock for every product, color and size'
      count={loaded ? pagination?.totalProducts : null}
      countLabel={filter ? 'Matching' : 'Products'}
    >
      <div className='flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6'>
        <div role='tablist' aria-label='Filter by stock' className='flex flex-wrap gap-1.5'>
          {FILTERS.map(item => {
            const active = filter === item.value
            const count = item.countKey ? stockSummary?.[item.countKey] : null
            return (
              <button
                key={item.value || 'all'}
                type='button'
                role='tab'
                aria-selected={active}
                onClick={() => {
                  setFilter(item.value)
                  setPage(1)
                }}
                className={`inline-flex h-9 items-center gap-2 border px-3 text-sm font-medium transition-colors ${
                  active ? 'border-ink bg-ink text-ivory' : 'border-line bg-white text-ink hover:border-ink'
                }`}
              >
                {item.label}
                {count != null && (
                  <span
                    className={`min-w-5 px-1 text-center text-[11px] font-semibold tabular-nums ${
                      active ? 'bg-ivory/20 text-ivory' : count > 0 ? `bg-ivory ${item.tone}` : 'bg-ivory text-ink-soft'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <div className='sm:w-80 [&>div]:border-0 [&>div]:p-0 [&_label]:max-w-none'>
          <SearchBox onSearch={handleSearch} placeholder='Search products by name' />
        </div>
      </div>

      {(error || message) && <PanelError>{message || error}</PanelError>}

      <div className='grid gap-4 bg-ivory/30 p-4 sm:p-6'>
        <p className='text-xs text-ink-soft'>
          Low stock means {LOW_STOCK} or fewer. For products with sizes, change each size and press Save stock. The product total updates by itself.
        </p>

        {products.map(product => (
          <ProductStockCard
            key={`${product._id}-${filter}`}
            product={product}
            startOpen={filter !== ''}
            onSaved={handleSaved}
            onError={setMessage}
          />
        ))}

        {loading && products.length === 0 && (
          <div className='border border-line bg-white px-6 py-16 text-center text-sm text-ink-soft'>
            Loading inventory…
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className='border border-line bg-white px-6 py-16 text-center'>
            <FiPackage aria-hidden='true' className='mx-auto size-8 text-ink-soft/50' />
            <p className='mt-3 font-medium'>
              {filter === 'low' ? 'Nothing is low on stock' : filter === 'out' ? 'Nothing is out of stock' : search ? 'No matching products' : 'No products yet'}
            </p>
            <p className='mt-1 text-sm text-ink-soft'>
              {filter ? 'Good news: every product here has enough stock.' : search ? 'Try another product name.' : 'Add a product to start managing inventory.'}
            </p>
          </div>
        )}
      </div>

      {loaded && pagination && pagination.totalProducts > 0 && (
        <Pagination
          firstRow={firstRow}
          lastRow={lastRow}
          total={pagination.totalProducts}
          page={pagination.page}
          totalPages={pagination.totalPages}
          hasPrev={pagination.hasPrevPage}
          hasNext={pagination.hasNextPage}
          disabled={loading}
          onPrev={() => setPage(page - 1)}
          onNext={() => setPage(page + 1)}
        />
      )}
    </TablePanel>
  )
}

export default InventoryManagement
