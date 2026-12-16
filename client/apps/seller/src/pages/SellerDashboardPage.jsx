import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { FiBox, FiPlus, FiRefreshCw } from 'react-icons/fi'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate } from '@shared/utils/format.js'
import { formatEstimatedDelivery } from '@shared/utils/delivery.js'
import { getMySellerDashboardThunk } from '@shared/redux/thunks/seller.thunk.js'
import { formatPaise as formatPrice } from '@shared/utils/formatPrice.js'

import Panel, { PanelLink } from '../components/dashboard/Panel.jsx'
import { SalesCards, StoreStrip, TodoCards } from '../components/dashboard/SummaryCards.jsx'
import { OrderStatusChart, SalesOverTime, TopProducts } from '../components/dashboard/SalesGraphs.jsx'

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
          <TodoCards stats={stats} />
          <SalesCards daily={myDashboard.daily || []} />

          <div className='grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]'>
            <SalesOverTime daily={myDashboard.daily || []} />
            <OrderStatusChart counts={myDashboard.statusCounts || []} />
          </div>

          <StoreStrip stats={stats} rating={myDashboard.rating || { average: 0, total: 0 }} followers={myDashboard.followers} />

          <div className='grid gap-6 xl:grid-cols-2'>
            <TopProducts products={myDashboard.topProducts || []} />
            <Panel
              title='Inventory watch'
              subtitle='Active products with five or fewer units available'
              action={
                <PanelLink to='/seller/products'>Manage products</PanelLink>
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

          <Panel
            title='Recent orders'
            subtitle='Latest orders containing your products'
            action={
              <PanelLink to='/seller/orders'>View all</PanelLink>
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
                    const status = order.sellerStatus !== 'cancelled' && ['cancelled', 'returned', 'delivered'].includes(order.orderStatus)
                      ? order.orderStatus
                      : order.sellerStatus
                    const style = ORDER_STATUS_STYLES[status] || ORDER_STATUS_STYLES.pending

                    return (
                      <tr key={order._id} className='transition-colors hover:bg-ivory/60'>
                        <td data-label='Order' className='px-4 py-4 sm:px-6'>
                          <Link to={`/seller/orders/${order._id}`} className='font-medium hover:text-clay hover:underline'>{order.orderNumber}</Link>
                          <p className='text-[13px] text-ink-soft'>{formatDate(order.createdAt)}</p>
                          {status !== 'cancelled' &&
                            order.orderStatus !== 'cancelled' &&
                            order.orderStatus !== 'returned' &&
                            order.orderStatus !== 'delivered' && (
                              <p className='text-[13px] text-ink-soft'>
                                Est. by {formatEstimatedDelivery(order)}
                              </p>
                            )}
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
        </div>
      )}
    </section>
  )
}

export default SellerDashboardPage
