import TableSkeleton from '@shared/components/panel/TableSkeleton.jsx'
import { useCallback, useMemo, useState } from 'react'
import { useLive } from '@shared/hooks/useLive.js'
import { FiRefreshCw } from 'react-icons/fi'
import { useAdminOrders } from '../hooks/useAdminOrders.js'
import { CARD_CLASS } from '../config/dashboard.js'
import {
  paisePerUnit,
  formatAxisCount,
  formatAxisMoney,
  formatNumber,
  formatOrders,
  formatMoney
} from '../utils/formatters.js'
import { PAYMENTS, STATUSES, buildPoints, paymentOf, periodRange, statusOf } from '../utils/orders.js'
import Chart from '@shared/components/charts/Chart.jsx'
import ChartCard from '../components/dashboard/ChartCard.jsx'
import DonutChart from '@shared/components/charts/DonutChart.jsx'
import EmptyState from '../components/dashboard/EmptyState.jsx'
import BarList from '../components/orders/BarList.jsx'
import OrderFilters from '../components/orders/OrderFilters.jsx'
import OrderStats from '../components/orders/OrderStats.jsx'
import OrdersTable from '../components/orders/OrdersTable.jsx'

const DEFAULT_FILTERS = { period: '30', startDate: '', endDate: '', status: '', paymentStatus: '', search: '' }

// Every order in one place: numbers, graphs and a table, all on the same filters
const AdminOrdersPage = () => {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [page, setPage] = useState(1)
  const [metric, setMetric] = useState('value')
  const [resetCount, setResetCount] = useState(0)

  const range = useMemo(() => periodRange(filters.period, filters), [filters])

  const params = useMemo(
    () => ({
      ...range,
      ...(filters.status && { status: filters.status }),
      ...(filters.paymentStatus && { paymentStatus: filters.paymentStatus }),
      ...(filters.search && { search: filters.search }),
      page,
      limit: 10
    }),
    [range, filters.status, filters.paymentStatus, filters.search, page]
  )

  const { data, loading, error, refresh } = useAdminOrders(params)

  // An order changed: load the numbers again
  useLive(refresh)

  // Any filter change goes back to the first page
  const changeFilters = useCallback(changes => {
    setFilters(current => ({ ...current, ...changes }))
    setPage(1)
  }, [])

  const reset = () => {
    setFilters(DEFAULT_FILTERS)
    setPage(1)
    setResetCount(count => count + 1)
  }

  const dirty = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS)

  const points = useMemo(() => (data ? buildPoints(data.daily, range) : []), [data, range])

  const statusItems = useMemo(
    () =>
      (data?.statuses || [])
        .map(row => ({ key: row.key, label: statusOf(row.key).label, value: row.orders, note: row.valuePaise, color: statusOf(row.key).color }))
        .sort((a, b) => STATUSES.findIndex(s => s.key === a.key) - STATUSES.findIndex(s => s.key === b.key)),
    [data]
  )

  const paymentItems = useMemo(
    () =>
      (data?.payments || [])
        .map(row => ({ key: row.key, label: paymentOf(row.key).label, value: row.orders, note: row.valuePaise, color: paymentOf(row.key).color }))
        .sort((a, b) => PAYMENTS.findIndex(p => p.key === a.key) - PAYMENTS.findIndex(p => p.key === b.key)),
    [data]
  )

  const periodLabel = range.startDate ? `${range.startDate} to ${range.endDate}` : 'all time'

  return (
    <div className='mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)] gap-6'>
      <header className='flex flex-wrap items-end justify-between gap-x-4 gap-y-3'>
        <div>
          <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Sales</p>
          <h2 className='mt-1 font-display text-2xl font-semibold tracking-[-0.03em] sm:text-3xl'>Orders</h2>
          <p className='mt-1 text-sm text-ink-soft'>
            {data ? `${formatNumber(data.summary.orders)} orders` : 'Loading orders'} · {periodLabel}
          </p>
        </div>
        <button
          type='button'
          onClick={refresh}
          disabled={loading}
          className='inline-flex h-10 items-center gap-2 border border-line bg-white px-4 text-xs font-semibold transition-colors hover:border-ink disabled:opacity-60'
        >
          <FiRefreshCw aria-hidden='true' className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </header>

      <OrderFilters key={resetCount} filters={filters} onChange={changeFilters} onReset={reset} dirty={dirty} />

      {/* Quick status filter: one click on a status shows only those orders */}
      {data && (
        <div role='group' aria-label='Filter by order status' className='relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0'>
          <button
            type='button'
            onClick={() => changeFilters({ status: '' })}
            className={`h-9 shrink-0 whitespace-nowrap border px-4 text-xs font-semibold transition-colors ${filters.status === '' ? 'border-ink bg-ink text-ivory' : 'border-line bg-white hover:border-ink'}`}
          >
            All {formatNumber(statusItems.reduce((sum, item) => sum + item.value, 0))}
          </button>
          {STATUSES.map(status => {
            const count = statusItems.find(item => item.key === status.key)?.value ?? 0
            const active = filters.status === status.key

            return (
              <button
                key={status.key}
                type='button'
                onClick={() => changeFilters({ status: active ? '' : status.key })}
                aria-pressed={active}
                className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap border px-3 text-xs font-semibold transition-colors ${active ? 'border-ink bg-ink text-ivory' : 'border-line bg-white hover:border-ink'}`}
              >
                <span aria-hidden='true' className={`size-2 rounded-full ${status.dot}`} />
                {status.label}
                <span className={active ? 'text-ivory/70' : 'text-ink-soft'}>{formatNumber(count)}</span>
              </button>
            )
          })}
        </div>
      )}

      {error && (
        <div role='alert' className='flex flex-wrap items-center justify-between gap-3 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
          <button type='button' onClick={refresh} className='font-semibold underline'>Try again</button>
        </div>
      )}

      {!data && loading && (
        <div className='overflow-hidden border border-line bg-white'>
          <div className='table-wrap overflow-x-auto'>
            <table className='stack-table w-full min-w-[820px] text-left text-sm'>
              <tbody className='divide-y divide-line'>
                <TableSkeleton columns={['text', 'text', 'line', 'line', 'line', 'pill', 'pill']} rows={8} label='Loading orders…' />
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && (
        <div className={`grid grid-cols-[minmax(0,1fr)] gap-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <OrderStats summary={data.summary} />

          <div className='grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-3'>
            <ChartCard
              className='xl:col-span-2'
              index={0}
              title={metric === 'value' ? 'Order value' : 'Number of orders'}
              subtitle={`Over time · ${periodLabel}`}
              aside={
                <div role='tablist' aria-label='Graph shows' className='flex border border-line text-xs font-semibold'>
                  {[['value', 'Value'], ['orders', 'Orders']].map(([key, label]) => (
                    <button
                      key={key}
                      type='button'
                      role='tab'
                      aria-selected={metric === key}
                      onClick={() => setMetric(key)}
                      className={`h-8 px-3 transition-colors ${metric === key ? 'bg-ink text-ivory' : 'text-ink-soft hover:bg-ivory'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              }
            >
              {points.length ? (
                metric === 'value' ? (
                  <Chart points={points} field='value' label='Order value over time' unit={paisePerUnit()} formatValue={formatMoney} formatAxis={formatAxisMoney} />
                ) : (
                  <Chart points={points} field='orders' label='Orders over time' type='bar' isCount formatValue={formatOrders} formatAxis={formatAxisCount} />
                )
              ) : (
                <EmptyState message='No orders in this period.' />
              )}
            </ChartCard>

            <ChartCard index={1} title='Orders by status' subtitle='Where every order stands'>
              {statusItems.length ? (
                <DonutChart items={statusItems} centerLabel='Orders' formatNote={formatMoney} />
              ) : (
                <EmptyState message='No orders in this period.' />
              )}
            </ChartCard>

            <ChartCard index={2} title='Payments' subtitle='Paid and waiting orders'>
              {paymentItems.length ? (
                <DonutChart items={paymentItems} centerLabel='Orders' formatNote={formatMoney} />
              ) : (
                <EmptyState message='No orders in this period.' />
              )}
            </ChartCard>

            <ChartCard index={3} title='Top stores' subtitle='By value of items sold'>
              {data.sellers.length ? (
                <BarList
                  items={data.sellers.map(seller => ({ key: seller.name, label: seller.name, value: seller.valuePaise, note: `${seller.units} units` }))}
                  formatValue={formatMoney}
                />
              ) : (
                <EmptyState message='No sales yet.' />
              )}
            </ChartCard>

            <ChartCard index={4} title='Top cities' subtitle='Where orders are delivered'>
              {data.cities.length ? (
                <BarList
                  color='bg-ink'
                  items={data.cities.map(city => ({ key: city.city, label: city.city, value: city.orders, note: formatMoney(city.valuePaise) }))}
                  formatValue={formatOrders}
                />
              ) : (
                <EmptyState message='No orders yet.' />
              )}
            </ChartCard>
          </div>

          <section className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
            <header className='flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-4 sm:px-6'>
              <div>
                <h3 className='font-display font-semibold tracking-[-0.01em]'>All orders</h3>
                <p className='mt-0.5 text-xs text-ink-soft'>Newest first · click an order to see its items and address</p>
              </div>
            </header>
            <OrdersTable orders={data.orders} pagination={data.pagination} loading={loading} onPage={setPage} />
          </section>
        </div>
      )}
    </div>
  )
}

export default AdminOrdersPage
