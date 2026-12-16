import { resizedImage } from '@shared/utils/image.js'
import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiBox, FiChevronDown, FiEdit2, FiLayers, FiPlus } from 'react-icons/fi'
import {
  changeProductStatusThunk,
  getSellerProductsThunk
} from '@shared/redux/thunks/products.thunk.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import SearchBox from '@shared/components/panel/SearchBox.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import TableSkeleton from '@shared/components/panel/TableSkeleton.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatPaise } from '@shared/utils/formatPrice.js'

const STATUS_STYLES = {
  draft: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn' },
  active: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok' },
  archived: { pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft' }
}

// Prices are stored in paise
const formatPrice = paise =>
  paise == null ? '—' : formatPaise(paise)

const actionButtonClass =
  'border px-3 py-2 text-xs font-semibold tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const GetAllProducts = () => {
  const [confirm, confirmDialog] = useConfirm()
  const dispatch = useDispatch()
  const state = useSelector(state => state.products)
  const { pagination, loading, error } = state
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loaded, setLoaded] = useState(false) // true once this seller's own list has arrived
  const [message, setMessage] = useState('')

  // The products list is shared with the storefront, so ignore it until this seller's list is loaded
  const products = loaded && !error ? state.products : []

  useEffect(() => {
    dispatch(getSellerProductsThunk({ page, limit: 10, search })).then(() => setLoaded(true))
  }, [dispatch, page, search])

  const handleSearch = useCallback(value => {
    setSearch(value)
    setPage(1)
  }, [])

  const changeStatus = async (product, status) => {
    setMessage('')
    const result = await dispatch(changeProductStatusThunk({
      id: product._id,
      status
    }))

    if (result.error) {
      setMessage(result.payload || 'Something went wrong')
      return
    }

    const refreshed = await dispatch(getSellerProductsThunk({ page, limit: 10, search }))
    if (refreshed.error) {
      setMessage(refreshed.payload || 'Status updated, but the product list could not refresh')
    }
  }

  const handleStatusChange = async (product, status) => {
    if (status === product.status) return

    if (status === 'archived') {
      const ok = await confirm({
        title: `Archive ${product.title}?`,
        message: 'It will be removed from the store. You can restore it later.',
        confirmLabel: 'Archive'
      })
      if (!ok) return
    }

    await changeStatus(product, status)
  }

  const firstRow = pagination ? (pagination.page - 1) * pagination.limit + 1 : 0
  const lastRow = firstRow + products.length - 1

  return (
    <>
    <TablePanel
      icon={FiBox}
      title='Products'
      description='Manage what you sell on ORLA'
      count={loaded ? pagination?.totalProducts : null}
      countLabel={search ? 'Matching products' : 'Total products'}
      actions={
        <Link
          to='/seller/products/new'
          className='flex h-[52px] items-center gap-2 bg-ink px-5 text-sm font-medium text-ivory transition-colors hover:bg-clay'
        >
          <FiPlus aria-hidden='true' className='size-4' />
          Add product
        </Link>
      }
    >
      <SearchBox onSearch={handleSearch} placeholder='Search your products by name' />

      {(error || message) && (
        <PanelError>{message || error}</PanelError>
      )}

      <div className='table-wrap overflow-x-auto'>
        <table className='stack-table w-full min-w-[720px] text-left text-sm'>
          <thead className='border-b border-line bg-ivory/70'>
            <tr>
              <th className={thClass}>Product</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Price</th>
              <th className={thClass}>Stock</th>
              <th className={`${thClass} text-right`}>Action</th>
            </tr>
          </thead>

          <tbody className={`divide-y divide-line transition-opacity duration-300 ${loading && products.length > 0 ? 'opacity-50' : ''}`}>
            {products.map(product => {
              const style = STATUS_STYLES[product.status] || STATUS_STYLES.archived
              const image = product.images?.[0]

              return (
                <tr key={product._id} className='transition-colors hover:bg-ivory/60'>
                  <td data-label='Product' className='px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3.5'>
                      {image ? (
                        <img
                          src={resizedImage(image.url, 120)}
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

                  <td data-label='Status' className='px-4 py-4 sm:px-6'>
                    <div className={`relative inline-flex items-center rounded-full border border-line ${style.pill} transition-colors focus-within:border-clay focus-within:ring-2 focus-within:ring-clay/20 ${loading ? 'opacity-60' : 'hover:border-ink/30'}`}>
                      <span
                        aria-hidden='true'
                        className={`pointer-events-none absolute left-3 size-1.5 rounded-full ${style.dot}`}
                      />
                      <label className='sr-only' htmlFor={`status-${product._id}`}>
                        Change status for {product.title}
                      </label>
                      <select
                        id={`status-${product._id}`}
                        value={product.status}
                        onChange={event => handleStatusChange(product, event.target.value)}
                        disabled={loading}
                        className='min-w-[118px] cursor-pointer appearance-none rounded-full bg-transparent py-2 pl-7 pr-9 text-xs font-semibold capitalize focus:outline-none disabled:cursor-not-allowed'
                      >
                        <option value='draft'>Draft</option>
                        <option value='active'>Active</option>
                        <option value='archived'>Archived</option>
                      </select>
                      <FiChevronDown
                        aria-hidden='true'
                        className='pointer-events-none absolute right-3 size-3.5 text-ink-soft'
                      />
                    </div>
                  </td>

                  <td data-label='Price' data-end className='whitespace-nowrap px-4 py-4 sm:px-6'>
                    <p className='font-medium'>{formatPrice(product.pricePaise)}</p>
                    {product.compareAtPricePaise > product.pricePaise && (
                      <p className='text-[13px] text-ink-soft line-through'>
                        {formatPrice(product.compareAtPricePaise)}
                      </p>
                    )}
                  </td>

                  <td data-label='Stock' className='px-4 py-4 sm:px-6'>
                    <span className={product.stockQuantity === 0 ? 'font-medium text-bad' : ''}>
                      {product.stockQuantity === 0 ? 'Out of stock' : product.stockQuantity}
                    </span>
                    {product.variants?.length > 0 && (
                      <p className='text-[13px] text-ink-soft'>
                        {product.variants.length} variant{product.variants.length === 1 ? '' : 's'}
                      </p>
                    )}
                  </td>

                  <td data-label='' className='px-4 py-4 sm:px-6'>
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
                    </div>
                  </td>
                </tr>
              )
            })}

            {loading && products.length === 0 && (
              <TableSkeleton columns={['avatar', 'pill', 'line', 'line', 'button']} label='Loading products…' />
            )}

            {!loading && !error && products.length === 0 && (
              <TableMessage colSpan={5} title={search ? 'No matching products' : 'No products yet'} hint={search ? 'Try another product name.' : 'Add your first product to start selling.'} />
            )}
          </tbody>
        </table>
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
    {confirmDialog}
    </>
  )
}

export default GetAllProducts
