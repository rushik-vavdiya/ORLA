import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiBox, FiEdit2, FiLayers, FiPlus } from 'react-icons/fi'
import {
  deleteProductThunk,
  getSellerProductsThunk,
  publishProductThunk
} from '@shared/redux/thunks/products.thunk.js'
import TablePanel from '@shared/components/panel/TablePanel.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import PanelError from '@shared/components/panel/PanelError.jsx'
import TableMessage from '@shared/components/panel/TableMessage.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'

const STATUS_STYLES = {
  draft: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn' },
  active: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok' },
  archived: { pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft' }
}

// Prices are stored in paise
const formatPrice = paise =>
  paise == null ? '—' : `₹${(paise / 100).toLocaleString('en-IN')}`

const actionButtonClass =
  'border px-3 py-2 text-xs font-semibold tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const GetAllProducts = () => {
  const [confirm, confirmDialog] = useConfirm()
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

  const handleArchive = async product => {
    const ok = await confirm({
      title: `Archive ${product.title}?`,
      message: 'It will be removed from the store. You can restore it later.',
      confirmLabel: 'Archive'
    })
    if (ok) {
      changeStatus(deleteProductThunk, product)
    }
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
      countLabel='Total products'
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

          <tbody className='divide-y divide-line'>
            {products.map(product => {
              const style = STATUS_STYLES[product.status] || STATUS_STYLES.archived
              const image = product.images?.[0]

              return (
                <tr key={product._id} className='transition-colors hover:bg-ivory/60'>
                  <td data-label='Product' className='px-4 py-4 sm:px-6'>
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

                  <td data-label='Status' className='px-4 py-4 sm:px-6'>
                    <StatusPill {...style} className='capitalize'>{product.status}</StatusPill>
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
              <TableMessage colSpan={5}>Loading products…</TableMessage>
            )}

            {!loading && !error && products.length === 0 && (
              <TableMessage colSpan={5} title='No products yet' hint='Add your first product to start selling.' />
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
