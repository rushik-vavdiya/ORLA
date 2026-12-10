import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiBox, FiChevronLeft, FiChevronRight, FiEdit2, FiLayers, FiPlus } from 'react-icons/fi'
import {
  deleteProductThunk,
  getSellerProductsThunk,
  publishProductThunk
} from '../../features/products/redux/products.thunk.js'

const STATUS_STYLES = {
  draft: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn' },
  active: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok' },
  archived: { pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft' }
}

// Prices are stored in paise
const formatPrice = paise =>
  paise == null ? '—' : `₹${(paise / 100).toLocaleString('en-IN')}`

const thClass =
  'px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft sm:px-6'

const actionButtonClass =
  'border px-3 py-2 text-xs font-semibold tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const GetAllProducts = () => {
  const dispatch = useDispatch()
  const state = useSelector(state => state.products)
  const { pagination, loading, error } = state
  const [page, setPage] = useState(1)
  const [loaded, setLoaded] = useState(false) // true once this seller's own list has arrived
  const [message, setMessage] = useState('')

  // The products list is shared with the storefront, so ignore it until this seller's list is loaded
  const products = loaded && !error ? state.products : []

  useEffect(() => {
    dispatch(getSellerProductsThunk({ page, limit: 10 })).then(() => setLoaded(true))
  }, [dispatch, page])

  // Publish or archive, then reload the list so the status is up to date
  const changeStatus = async (thunk, product) => {
    setMessage('')
    const result = await dispatch(thunk(product._id))

    if (result.error) {
      setMessage(result.payload || 'Something went wrong')
      return
    }

    dispatch(getSellerProductsThunk({ page, limit: 10 }))
  }

  const handleArchive = product => {
    if (window.confirm(`Archive ${product.title}? It will be removed from the store.`)) {
      changeStatus(deleteProductThunk, product)
    }
  }

  const firstRow = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + products.length - 1

  return (
    <section className='overflow-hidden border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'>
      <header className='flex flex-wrap items-center justify-between gap-4 border-b border-line px-4 py-5 sm:px-6'>
        <div className='flex items-center gap-4'>
          <span className='grid size-11 place-items-center bg-clay/10 text-clay'>
            <FiBox aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h2 className='font-display text-lg font-semibold tracking-[-0.02em]'>Products</h2>
            <p className='text-sm text-ink-soft'>Manage what you sell on ORLA</p>
          </div>
        </div>

        <div className='flex items-center gap-3'>
          {loaded && pagination && (
            <div className='border border-line bg-ivory px-4 py-2 text-right'>
              <p className='font-display text-xl font-semibold leading-none'>
                {pagination.totalProducts}
              </p>
              <p className='mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                Total products
              </p>
            </div>
          )}
          <Link
            to='/seller/products/new'
            className='flex h-[52px] items-center gap-2 bg-ink px-5 text-sm font-medium text-ivory transition-colors hover:bg-clay'
          >
            <FiPlus aria-hidden='true' className='size-4' />
            Add product
          </Link>
        </div>
      </header>

      {(error || message) && (
        <p className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>
          {message || error}
        </p>
      )}

      <div className='overflow-x-auto'>
        <table className='w-full min-w-[720px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Product</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Price</th>
              <th className={thClass}>Stock</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className='divide-y divide-line'>
            {products.map(product => {
              const style = STATUS_STYLES[product.status] || STATUS_STYLES.archived
              const image = product.images?.[0]

              return (
                <tr key={product._id} className='transition-colors hover:bg-ivory/60'>
                  <td className='px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3.5'>
                      {image ? (
                        <img
                          src={image.url}
                          alt=''
                          loading='lazy'
                          className='size-12 shrink-0 bg-stone object-cover'
                        />
                      ) : (
                        <span
                          aria-hidden='true'
                          className='grid size-12 shrink-0 place-items-center bg-stone text-ink-soft'
                        >
                          <FiBox className='size-4' />
                        </span>
                      )}
                      <div className='min-w-0'>
                        <p className='max-w-[260px] truncate font-medium'>{product.title}</p>
                        <p className='truncate text-[13px] text-ink-soft'>/{product.slug}</p>
                      </div>
                    </div>
                  </td>

                  <td className='px-4 py-4 sm:px-6'>
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium capitalize ${style.pill}`}
                    >
                      <span aria-hidden='true' className={`size-1.5 rounded-full ${style.dot}`} />
                      {product.status}
                    </span>
                  </td>

                  <td className='whitespace-nowrap px-4 py-4 sm:px-6'>
                    <p className='font-medium'>{formatPrice(product.pricePaise)}</p>
                    {product.compareAtPricePaise > product.pricePaise && (
                      <p className='text-[13px] text-ink-soft line-through'>
                        {formatPrice(product.compareAtPricePaise)}
                      </p>
                    )}
                  </td>

                  <td className='px-4 py-4 sm:px-6'>
                    <span className={product.stockQuantity === 0 ? 'font-medium text-bad' : ''}>
                      {product.stockQuantity === 0 ? 'Out of stock' : product.stockQuantity}
                    </span>
                    {product.variants?.length > 0 && (
                      <p className='text-[13px] text-ink-soft'>
                        {product.variants.length} variant{product.variants.length === 1 ? '' : 's'}
                      </p>
                    )}
                  </td>

                  <td className='px-4 py-4 sm:px-6'>
                    <div className='flex justify-end gap-2'>
                      {product.status !== 'archived' && (
                        <Link
                          to={`/seller/products/${product._id}/variants`}
                          className={`${actionButtonClass} inline-flex items-center gap-1.5 border-line hover:border-ink`}
                        >
                          <FiLayers aria-hidden='true' className='size-3.5' />
                          Variants
                        </Link>
                      )}
                      {product.status !== 'archived' && (
                        <Link
                          to={`/seller/products/${product._id}/edit`}
                          className={`${actionButtonClass} inline-flex items-center gap-1.5 border-line hover:border-ink`}
                        >
                          <FiEdit2 aria-hidden='true' className='size-3.5' />
                          Edit
                        </Link>
                      )}
                      {product.status === 'draft' && (
                        <button
                          type='button'
                          onClick={() => changeStatus(publishProductThunk, product)}
                          disabled={loading}
                          className={`${actionButtonClass} border-ok/30 text-ok hover:border-ok hover:bg-ok hover:text-white`}
                        >
                          Publish
                        </button>
                      )}
                      {product.status === 'active' && (
                        <button
                          type='button'
                          onClick={() => handleArchive(product)}
                          disabled={loading}
                          className={`${actionButtonClass} border-bad/30 text-bad hover:border-bad hover:bg-bad hover:text-white`}
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}

            {loading && products.length === 0 && (
              <tr>
                <td colSpan={5} className='px-6 py-16 text-center text-ink-soft'>
                  Loading products…
                </td>
              </tr>
            )}

            {!loading && !error && products.length === 0 && (
              <tr>
                <td colSpan={5} className='px-6 py-16 text-center'>
                  <p className='font-medium'>No products yet</p>
                  <p className='mt-1 text-sm text-ink-soft'>Add your first product to start selling.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {loaded && pagination && pagination.totalProducts > 0 && (
        <footer className='flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ivory/40 px-4 py-4 text-sm sm:px-6'>
          <p className='text-ink-soft'>
            Showing <span className='font-medium text-ink'>{firstRow}–{lastRow}</span> of{' '}
            <span className='font-medium text-ink'>{pagination.totalProducts}</span>
          </p>

          {pagination.totalPages > 1 && (
            <div className='flex items-center gap-3'>
              <span className='text-ink-soft'>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className='flex'>
                <button
                  type='button'
                  onClick={() => setPage(page - 1)}
                  disabled={!pagination.hasPrevPage || loading}
                  aria-label='Previous page'
                  className='grid size-9 place-items-center border border-line bg-white transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line'
                >
                  <FiChevronLeft aria-hidden='true' className='size-4' />
                </button>
                <button
                  type='button'
                  onClick={() => setPage(page + 1)}
                  disabled={!pagination.hasNextPage || loading}
                  aria-label='Next page'
                  className='-ml-px grid size-9 place-items-center border border-line bg-white transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line'
                >
                  <FiChevronRight aria-hidden='true' className='size-4' />
                </button>
              </div>
            </div>
          )}
        </footer>
      )}
    </section>
  )
}

export default GetAllProducts
