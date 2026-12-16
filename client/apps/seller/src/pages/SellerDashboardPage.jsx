import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import {
  FiAlertTriangle,
  FiBox,
  FiPlus,
  FiRefreshCw,
  FiShoppingCart,
  FiTrendingUp
} from 'react-icons/fi'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate } from '@shared/utils/format.js'
import { getMySellerDashboardThunk } from '@shared/redux/thunks/seller.thunk.js'

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
})

const formatPrice = paise => currency.format((paise || 0) / 100)
const formatNumber = value => (value || 0).toLocaleString('en-IN')

const ORDER_STATUS_STYLES = {
  pending: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Pending' },
  confirmed: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Confirmed' },
  processing: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Processing' },
  shipped: { pill: 'bg-ink/10 text-ink', dot: 'bg-ink', label: 'Shipped' },
  out_for_delivery: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Out for delivery' },
  delivered: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Delivered' },
  cancelled: { pill: 'bg-bad/10 text-bad', dot: 'bg-bad', label: 'Cancelled' },
  returned: { pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft', label: 'Returned' }
}

const METRICS = [
  {
    key: 'orderValuePaise',
    label: 'Order value',
    note: 'Excludes cancelled and returned orders',
    icon: FiTrendingUp,
    format: formatPrice,
    tone: 'text-ok'
  },
  {
    key: 'totalOrders',
    label: 'Total orders',
    note: 'Orders that include your products',
    icon: FiShoppingCart,
    format: formatNumber,
    tone: 'text-clay'
  },
  {
    key: 'activeProducts',
    label: 'Active products',
    note: 'Currently visible in your store',
    icon: FiBox,
    format: formatNumber,
    tone: 'text-ink'
  },
  {
    key: 'lowStockProducts',
    label: 'Stock alerts',
    note: 'Active products with 5 or fewer left',
    icon: FiAlertTriangle,
    format: formatNumber,
    tone: 'text-warn'
  }
]

const Panel = ({ title, subtitle, action, children, className = '' }) => (
  <section className={`overflow-hidden border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)] ${className}`}>
    <header className='flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4'>
      <div>
        <h2 className='font-display font-semibold tracking-[-0.01em]'>{title}</h2>
        {subtitle && <p className='mt-1 text-xs text-ink-soft'>{subtitle}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>
)

const DashboardSkeleton = () => (
  <div className='mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4' role='status' aria-label='Loading seller dashboard'>
    {[0, 1, 2, 3].map(item => (
      <div key={item} className='animate-pulse border border-line bg-white p-5'>
        <div className='h-3 w-24 bg-stone/60' />
        <div className='mt-5 h-8 w-32 bg-stone/60' />
        <div className='mt-4 h-3 w-40 bg-stone/60' />
      </div>
    ))}
  </div>
)

const SellerDashboardPage = () => {
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)
  const { myDashboard, myDashboardLoading, myDashboardError } = useSelector(state => state.seller)

  const refresh = useCallback(() => {
    dispatch(getMySellerDashboardThunk())
  }, [dispatch])

  useEffect(() => {
    refresh()
  }, [refresh])

  const stats = myDashboard?.stats
  const hasOpenOrders = (myDashboard?.orderStatuses || []).length > 0
  const statusTotal = (myDashboard?.orderStatuses || []).reduce((total, item) => total + item.total, 0)
  const recentOrders = myDashboard?.recentOrders || []
  const lowStockProducts = myDashboard?.lowStockProducts || []

  return (
    <section className='mx-auto max-w-[1400px]'>
      <header className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Seller overview</p>
          <h1 className='mt-2 font-display text-3xl font-semibold tracking-[-0.03em]'>
            {myDashboard?.storeName || `Welcome back, ${user?.name || 'seller'}`}
          </h1>
          <p className='mt-2 text-sm text-ink-soft'>Your store performance and the tasks that need attention.</p>
        </div>

        <div className='flex flex-wrap gap-2'>
          <button
            type='button'
            onClick={refresh}
            disabled={myDashboardLoading}
            className='inline-flex h-10 items-center gap-2 border border-line bg-white px-4 text-xs font-semibold tracking-wide transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50'
          >
            <FiRefreshCw aria-hidden='true' className={`size-4 ${myDashboardLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to='/seller/products/new'
            className='inline-flex h-10 items-center gap-2 bg-ink px-4 text-xs font-semibold tracking-wide text-ivory transition-colors hover:bg-clay'
          >
            <FiPlus aria-hidden='true' className='size-4' />
            Add product
          </Link>
        </div>
      </header>

      <p className='sr-only' role='status'>
        {myDashboardLoading ? 'Updating seller dashboard' : 'Seller dashboard is up to date'}
      </p>

      {myDashboardError && (
        <div role='alert' className='mt-6 flex flex-wrap items-center justify-between gap-3 border border-bad/20 bg-bad/5 px-4 py-3 text-sm text-bad'>
          <span>{myDashboardError}</span>
          <button type='button' onClick={refresh} className='font-semibold underline underline-offset-4'>
            Try again
          </button>
        </div>
      )}

      {!myDashboard && myDashboardLoading && <DashboardSkeleton />}

      {myDashboard && (
        <div aria-busy={myDashboardLoading} className={`mt-6 space-y-6 transition-opacity ${myDashboardLoading ? 'opacity-60' : ''}`}>
          <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
            {METRICS.map(({ key, label, note, icon: Icon, format, tone }) => (
              <article key={key} className='border border-line bg-white p-5 shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'>
                <div className='flex items-start justify-between gap-3'>
                  <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>{label}</p>
                  <span className={`grid size-9 place-items-center rounded-full bg-current/10 ${tone}`}>
                    <Icon aria-hidden='true' className='size-[18px]' />
                  </span>
                </div>
                <p className='mt-4 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] tabular-nums'>
                  {format(stats?.[key])}
                </p>
                <p className='mt-3 text-xs text-ink-soft'>
                  {key === 'totalOrders' && stats?.pendingOrders > 0
                    ? `${formatNumber(stats.pendingOrders)} awaiting confirmation`
                    : key === 'activeProducts'
                      ? `${formatNumber(stats?.draftProducts)} drafts · ${formatNumber(stats?.totalProducts)} total`
                      : key === 'lowStockProducts'
                        ? `${formatNumber(stats?.outOfStockProducts)} out of stock`
                        : note}
                </p>
              </article>
            ))}
          </div>

          <div className='grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.9fr)]'>
            <Panel
              title='Recent orders'
              subtitle='Latest orders containing your products'
              action={
                <Link to='/seller/orders' className='text-xs font-semibold text-clay transition-colors hover:text-ink'>
                  View all
                </Link>
              }
            >
              <div className='table-wrap overflow-x-auto'>
                <table className='stack-table w-full min-w-[640px] text-left text-sm'>
                  <thead className='border-b border-line bg-ivory/70'>
                    <tr>
                      <th className={thClass}>Order</th>
                      <th className={thClass}>Customer</th>
                      <th className={thClass}>Your items</th>
                      <th className={thClass}>Your total</th>
                      <th className={thClass}>Status</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-line'>
                    {recentOrders.map(order => {
                      const status = ['cancelled', 'returned', 'delivered'].includes(order.orderStatus)
                        ? order.orderStatus
                        : order.sellerStatus
                      const style = ORDER_STATUS_STYLES[status] || ORDER_STATUS_STYLES.pending

                      return (
                        <tr key={order._id} className='transition-colors hover:bg-ivory/60'>
                          <td data-label='Order' className='px-4 py-4 sm:px-6'>
                            <p className='font-medium'>{order.orderNumber}</p>
                            <p className='text-[13px] text-ink-soft'>{formatDate(order.createdAt)}</p>
                          </td>
                          <td data-label='Customer' className='px-4 py-4 sm:px-6'>{order.customerName || 'Customer'}</td>
                          <td data-label='Your items' className='px-4 py-4 sm:px-6'>
                            {formatNumber(order.itemsOrdered)} {order.itemsOrdered === 1 ? 'item' : 'items'}
                          </td>
                          <td data-label='Your total' className='whitespace-nowrap px-4 py-4 font-medium sm:px-6'>
                            {formatPrice(order.sellerValuePaise)}
                          </td>
                          <td data-label='Status' className='px-4 py-4 sm:px-6'>
                            <StatusPill pill={style.pill} dot={style.dot}>{style.label}</StatusPill>
                          </td>
                        </tr>
                      )
                    })}
                    {recentOrders.length === 0 && (
                      <tr>
                        <td colSpan={5} className='px-6 py-12 text-center'>
                          <p className='text-sm font-medium'>No orders yet</p>
                          <p className='mt-1 text-xs text-ink-soft'>Orders for your products will appear here.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel
              title='Fulfilment status'
              subtitle='Orders that still need your attention'
              action={
                <Link to='/seller/orders' className='text-xs font-semibold text-clay transition-colors hover:text-ink'>
                  Manage orders
                </Link>
              }
            >
              {hasOpenOrders ? (
                <ul className='grid gap-5 p-5'>
                  {['pending', 'confirmed', 'processing'].map(status => {
                    const count = myDashboard.orderStatuses.find(item => item._id === status)?.total || 0
                    const style = ORDER_STATUS_STYLES[status]
                    const width = statusTotal ? `${(count / statusTotal) * 100}%` : '0%'

                    return (
                      <li key={status}>
                        <div className='mb-2 flex items-center justify-between gap-3'>
                          <span className='flex items-center gap-2 text-sm font-medium'>
                            <span aria-hidden='true' className={`size-2 rounded-full ${style.dot}`} />
                            {style.label}
                          </span>
                          <span className='text-sm font-semibold tabular-nums'>{formatNumber(count)}</span>
                        </div>
                        <div className='h-2 overflow-hidden rounded-full bg-stone/60'>
                          <span className={`block h-full rounded-full ${style.dot}`} style={{ width }} />
                        </div>
                      </li>
                    )
                  })}
                  <li className='border-t border-line pt-4 text-xs text-ink-soft'>
                    {formatNumber(stats?.pendingOrders)} {stats?.pendingOrders === 1 ? 'order is' : 'orders are'} awaiting confirmation.
                  </li>
                </ul>
              ) : (
                <div className='grid min-h-48 place-items-center px-6 text-center'>
                  <p className='text-sm text-ink-soft'>No open orders to fulfil right now.</p>
                </div>
              )}
            </Panel>
          </div>

          <Panel
            title='Inventory watch'
            subtitle='Active products with five or fewer units available'
            action={
              <Link to='/seller/products' className='text-xs font-semibold text-clay transition-colors hover:text-ink'>
                Manage products
              </Link>
            }
          >
            {lowStockProducts.length > 0 ? (
              <ul className='divide-y divide-line'>
                {lowStockProducts.map(product => (
                  <li key={product._id} className='flex flex-wrap items-center justify-between gap-3 px-5 py-4'>
                    <div className='flex min-w-0 items-center gap-3'>
                      <span className='grid size-10 shrink-0 place-items-center bg-warn/10 text-warn'>
                        <FiBox aria-hidden='true' className='size-4' />
                      </span>
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-medium'>{product.title}</p>
                        <p className={`mt-0.5 text-xs ${product.stockQuantity === 0 ? 'font-semibold text-bad' : 'text-ink-soft'}`}>
                          {product.stockQuantity === 0 ? 'Out of stock' : `${formatNumber(product.stockQuantity)} left`}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={`/seller/products/${product._id}/edit`}
                      className='text-xs font-semibold text-ink-soft underline-offset-4 transition-colors hover:text-clay hover:underline'
                    >
                      Update stock
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className='grid min-h-32 place-items-center px-6 text-center'>
                <p className='text-sm text-ink-soft'>No low-stock products. Your tracked inventory is in good shape.</p>
              </div>
            )}
          </Panel>
        </div>
      )}
    </section>
  )
}

export default SellerDashboardPage
