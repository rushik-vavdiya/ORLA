import { resizedImage } from '@shared/utils/image.js'
import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiBox, FiChevronDown, FiEdit2, FiLayers, FiPackage } from 'react-icons/fi'
import {
  getSellerProductsThunk,
  updateProductThunk
} from '@shared/redux/thunks/products.thunk.js'
import { updateVariantThunk } from '@shared/redux/thunks/variants.thunk.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'

const stockInputClass =
  'h-10 w-24 border border-line bg-white px-3 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay disabled:bg-stone'

const stockButtonClass =
  'inline-flex h-10 items-center justify-center border border-ink bg-ink px-4 text-xs font-semibold text-ivory transition-colors hover:border-clay hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50'

const StockEditor = ({ id, label, value, saving, onSave }) => {
  const [stock, setStock] = useState(String(value ?? 0))
  const numericStock = Number(stock)
  const validStock = stock.trim() !== '' &&
    Number.isSafeInteger(numericStock) &&
    numericStock >= 0
  const changed = validStock && numericStock !== value

  const handleSubmit = async event => {
    event.preventDefault()
    if (!changed || saving) return
    await onSave(numericStock)
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-wrap items-center gap-2'>
      <label htmlFor={`stock-${id}`} className='sr-only'>
        Stock for {label}
      </label>
      <input
        id={`stock-${id}`}
        type='number'
        min='0'
        step='1'
        required
        value={stock}
        onChange={event => setStock(event.target.value)}
        disabled={saving}
        aria-invalid={!validStock}
        className={stockInputClass}
      />
      <button
        type='submit'
        disabled={!changed || saving}
        className={stockButtonClass}
      >
        {saving ? 'Saving…' : 'Save'}
      </button>
      {!validStock && (
        <p className='basis-full text-xs text-bad'>
          {stock.trim() ? 'Enter a whole number of 0 or more.' : 'Stock is required.'}
        </p>
      )}
    </form>
  )
}

const InventoryManagement = () => {
  const dispatch = useDispatch()
  const { products: stateProducts, pagination, loading, error } = useSelector(state => state.products)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [savingId, setSavingId] = useState(null)
  const [message, setMessage] = useState('')
  const products = loaded && !error ? stateProducts : []

  useEffect(() => {
    dispatch(getSellerProductsThunk({ page, limit: 10, search }))
      .then(() => setLoaded(true))
  }, [dispatch, page, search])

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [])

  const saveStock = async (id, type, stock) => {
    setMessage('')
    setSavingId(id)

    const result = type === 'variant'
      ? await dispatch(updateVariantThunk({ id, variantData: { stock } }))
      : await dispatch(updateProductThunk({
        id,
        productData: { stockQuantity: stock }
      }))

    if (result.error) {
      setMessage(result.payload || 'Could not update stock')
      setSavingId(null)
      return
    }

    const refreshed = await dispatch(
      getSellerProductsThunk({ page, limit: 10, search })
    )
    if (refreshed.error) {
      setMessage(refreshed.payload || 'Stock was saved, but inventory could not refresh')
    }

    setSavingId(null)
  }

  const firstRow = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + products.length - 1

  return (
    <TablePanel
      icon={FiPackage}
      title='Inventory'
      description='Update available stock for products and variants'
      count={loaded ? pagination?.totalProducts : null}
      countLabel='Products'
    >
      <div className='border-b border-line bg-ivory/50 px-4 py-3 text-sm leading-6 text-ink-soft sm:px-6'>
        Products without variants use product stock. For products with variants, update each variant; the product total is calculated automatically.
      </div>

      <SearchBox onSearch={handleSearch} placeholder='Search your products by name' />

      {(error || message) && <PanelError>{message || error}</PanelError>}

      <div className='grid gap-4 p-4 sm:p-6'>
        {products.map(product => {
          const variants = product.variants || []
          const image = product.images?.[0]

          return (
            <article key={product._id} className='overflow-hidden border border-line bg-white'>
              <header className='flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5'>
                <div className='flex min-w-0 items-center gap-3.5'>
                  {image ? (
                    <img
                      src={resizedImage(image.url, 120)}
                      alt=''
                      loading='lazy'
                      className='size-12 shrink-0 bg-stone object-cover'
                    />
                  ) : (
                    <span aria-hidden='true' className='grid size-12 shrink-0 place-items-center bg-stone text-ink-soft'>
                      <FiBox className='size-4' />
                    </span>
                  )}
                  <div className='min-w-0'>
                    <p className='truncate font-medium'>{product.title}</p>
                    <p className='truncate text-[13px] text-ink-soft'>/{product.slug}</p>
                  </div>
                </div>

                <div className='flex flex-wrap items-center gap-3'>
                  <span className='border border-line bg-ivory px-3 py-2 text-xs font-medium text-ink-soft'>
                    {variants.length
                      ? `${product.stockQuantity ?? 0} total across ${variants.length} variants`
                      : `${product.stockQuantity ?? 0} in stock`}
                  </span>
                  <Link
                    to={`/seller/products/${product._id}/edit`}
                    aria-label={`Edit ${product.title}`}
                    className='inline-flex h-10 items-center gap-2 border border-line px-3 text-xs font-semibold transition-colors hover:border-ink'
                  >
                    <FiEdit2 aria-hidden='true' className='size-3.5' />
                    Product
                  </Link>
                </div>
              </header>

              {/* Variants stay closed until clicked */}
              {variants.length > 0 ? (
                <details className='group border-t border-line bg-ivory/30'>
                  <summary className='flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-ivory sm:px-5 [&::-webkit-details-marker]:hidden'>
                    <h3 className='text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>
                      Variant stock ({variants.length})
                    </h3>
                    <FiChevronDown aria-hidden='true' className='size-4 text-ink-soft transition-transform group-open:rotate-180' />
                  </summary>

                  <div className='flex justify-end border-t border-line px-4 py-2 sm:px-5'>
                    <Link
                      to={`/seller/products/${product._id}/variants`}
                      className='inline-flex items-center gap-1.5 text-xs font-semibold text-clay transition-colors hover:text-ink'
                    >
                      <FiLayers aria-hidden='true' className='size-3.5' />
                      Manage variants
                    </Link>
                  </div>

                  <div className='divide-y divide-line border-t border-line'>
                    {variants.map(variant => (
                      <div
                        key={`${variant._id}-${variant.stock}`}
                        className='flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5'
                      >
                        <div className='min-w-0'>
                          <p className='truncate text-sm font-medium'>{variant.variantName}</p>
                          <p className='mt-0.5 truncate text-xs text-ink-soft'>SKU: {variant.sku}</p>
                        </div>
                        <StockEditor
                          key={`variant-stock-${variant._id}-${variant.stock}`}
                          id={`variant-${variant._id}`}
                          label={`${product.title} ${variant.variantName}`}
                          value={variant.stock}
                          saving={savingId === variant._id || loading}
                          onSave={stock => saveStock(variant._id, 'variant', stock)}
                        />
                      </div>
                    ))}
                  </div>
                </details>
              ) : (
                <div className='flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ivory/30 px-4 py-3 sm:px-5'>
                  <div>
                    <p className='text-sm font-medium'>Product stock</p>
                    <p className='mt-0.5 text-xs text-ink-soft'>Available quantity</p>
                  </div>
                  <StockEditor
                    key={`product-stock-${product._id}-${product.stockQuantity}`}
                    id={`product-${product._id}`}
                    label={product.title}
                    value={product.stockQuantity}
                    saving={savingId === product._id || loading}
                    onSave={stock => saveStock(product._id, 'product', stock)}
                  />
                </div>
              )}
            </article>
          )
        })}

        {loading && products.length === 0 && (
          <div className='border border-line bg-white px-6 py-16 text-center text-sm text-ink-soft'>
            Loading inventory…
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className='border border-line bg-white px-6 py-16 text-center'>
            <p className='font-medium'>{search ? 'No matching products' : 'No products yet'}</p>
            <p className='mt-1 text-sm text-ink-soft'>
              {search ? 'Try another product name.' : 'Add a product to start managing inventory.'}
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
