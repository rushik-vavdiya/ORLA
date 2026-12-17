import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLive } from '@shared/hooks/useLive.js'
import {
  FiCheckCircle,
  FiCreditCard,
  FiDollarSign,
  FiRefreshCw,
  FiTrendingUp,
  FiUsers,
  FiXCircle
} from 'react-icons/fi'
import { getAdminPaymentOverview } from '@shared/api/payment.api.js'
import Chart from '@shared/components/charts/Chart.jsx'
import DonutChart from '@shared/components/charts/DonutChart.jsx'
import Pagination from '@shared/components/panel/Pagination.jsx'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import TableSkeleton from '@shared/components/panel/TableSkeleton.jsx'
import { formatDateTime } from '@shared/utils/format.js'
import { CARD_CLASS } from '../config/dashboard.js'
import AnimatedNumber from '../components/dashboard/AnimatedNumber.jsx'
import ChartCard from '../components/dashboard/ChartCard.jsx'
import EmptyState from '../components/dashboard/EmptyState.jsx'
import BarList from '../components/orders/BarList.jsx'
import {
  formatAxisCount,
  formatAxisMoney,
  formatMoney,
  formatNumber,
  paisePerUnit
} from '../utils/formatters.js'
import { PERIODS, buildPoints, periodRange } from '../utils/orders.js'

const LIMIT = 20
const PAID = { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Paid' }

const METHOD_COLORS = {
  card: 'text-clay',
  upi: 'text-ok',
  netbanking: 'text-ink',
  wallet: 'text-warn',
  emi: 'text-clay/70',
  other: 'text-ink-soft'
}

const STATUS_META = {
  paid: { label: 'Paid', color: 'text-ok' },
  created: { label: 'Pending', color: 'text-warn' },
  failed: { label: 'Failed', color: 'text-bad' }
}

const formatPayments = value =>
  `${formatNumber(value)} ${value === 1 ? 'payment' : 'payments'}`

const Stat = ({ label, icon: Icon, color, value, money, note, index }) => (
  <article
    className={`dash-rise min-w-0 ${CARD_CLASS} p-4 sm:p-5`}
    style={{ '--delay': `${index * 60}ms` }}
  >
    <div className='flex items-start justify-between gap-3'>
      <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft sm:text-[11px]'>
        {label}
      </p>
      <span className={`grid size-9 place-items-center rounded-full bg-current/10 ${color}`}>
        <Icon aria-hidden='true' className='size-[18px]' />
      </span>
    </div>
    <p className='mt-3 truncate font-display text-[clamp(1.2rem,5.4vw,1.75rem)] font-semibold leading-none tracking-[-0.03em] tabular-nums'>
      <AnimatedNumber value={value} format={money ? formatMoney : formatNumber} />
    </p>
    <p className='mt-2 text-xs text-ink-soft'>{note}</p>
  </article>
)

const AdminPaymentsPage = () => {
  const [period, setPeriod] = useState('30')
  const [custom, setCustom] = useState({ startDate: '', endDate: '' })
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [metric, setMetric] = useState('value')
  const [tick, setTick] = useState(0)
  const [state, setState] = useState({ data: null, error: '', loaded: null })

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  const range = useMemo(() => periodRange(period, custom), [period, custom])

  const params = useMemo(
    () => ({
      ...range,
      ...(search && { search }),
      page,
      limit: LIMIT
    }),
    [range, search, page]
  )

  const key = JSON.stringify(params)
  const request = `${key}|${tick}`
  const refresh = useCallback(() => setTick(value => value + 1), [])

  useEffect(() => {
    let cancelled = false

    getAdminPaymentOverview(JSON.parse(key))
      .then(response => {
        if (!cancelled) {
          setState({ data: response.data.data, error: '', loaded: request })
        }
      })
      .catch(err => {
        if (!cancelled) {
          setState(current => ({
            ...current,
            error: err.response?.data?.message || 'Could not load payments',
            loaded: request
          }))
        }
      })

    return () => {
      cancelled = true
    }
  }, [key, request])

  useLive(refresh)

  const loading = state.loaded !== request
  const data = state.data
  const error = state.error

  const points = useMemo(() => {
    if (!data?.daily?.length) return []
    return buildPoints(
      data.daily.map(row => ({
        date: row.date,
        orders: row.payments,
        valuePaise: row.valuePaise
      })),
      range
    ).map(point => ({
      ...point,
      payments: point.orders
    }))
  }, [data, range])

  const methodItems = useMemo(
    () =>
      (data?.methods || []).map(row => ({
        key: row.key,
        label: row.key === 'other' ? 'Other' : row.key,
        value: row.payments,
        note: row.valuePaise,
        color: METHOD_COLORS[row.key] || METHOD_COLORS.other
      })),
    [data]
  )

  const statusItems = useMemo(
    () =>
      (data?.statuses || []).map(row => ({
        key: row.key,
        label: STATUS_META[row.key]?.label || row.key,
        value: row.payments,
        note: row.valuePaise,
        color: STATUS_META[row.key]?.color || 'text-ink-soft'
      })),
    [data]
  )

  const periodLabel = range.startDate
    ? `${range.startDate} to ${range.endDate}`
    : 'all time'

  const summary = data?.summary || {
    payments: 0,
    valuePaise: 0,
    customers: 0,
    averagePaise: 0,
    pending: 0,
    failed: 0
  }

  return (
    <div className='mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)] gap-6'>
      <header className='flex flex-wrap items-end justify-between gap-x-4 gap-y-3'>
        <div>
          <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
            Sales
          </p>
          <h2 className='mt-1 font-display text-2xl font-semibold tracking-[-0.03em] sm:text-3xl'>
            Payments
          </h2>
          <p className='mt-1 text-sm text-ink-soft'>
            {data
              ? `${formatNumber(summary.payments)} paid · ${formatMoney(summary.valuePaise)}`
              : 'Loading payments'}{' '}
            · {periodLabel}
          </p>
        </div>
        <button
          type='button'
          onClick={refresh}
          disabled={loading}
          className='inline-flex h-10 items-center gap-2 border border-line bg-white px-4 text-xs font-semibold transition-colors hover:border-ink disabled:opacity-60'
        >
          <FiRefreshCw
            aria-hidden='true'
            className={`size-4 ${loading ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </header>

      <div className='flex flex-wrap items-end gap-3'>
        <label className='grid gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>
          Period
          <select
            value={period}
            onChange={event => {
              setPeriod(event.target.value)
              setPage(1)
            }}
            className='h-10 min-w-[160px] border border-line bg-white px-3 text-sm font-medium normal-case tracking-normal text-ink'
          >
            {PERIODS.map(item => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        {period === 'custom' && (
          <>
            <label className='grid gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>
              From
              <input
                type='date'
                value={custom.startDate}
                onChange={event => {
                  setCustom(current => ({
                    ...current,
                    startDate: event.target.value
                  }))
                  setPage(1)
                }}
                className='h-10 border border-line bg-white px-3 text-sm font-medium normal-case tracking-normal text-ink'
              />
            </label>
            <label className='grid gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>
              To
              <input
                type='date'
                value={custom.endDate}
                onChange={event => {
                  setCustom(current => ({
                    ...current,
                    endDate: event.target.value
                  }))
                  setPage(1)
                }}
                className='h-10 border border-line bg-white px-3 text-sm font-medium normal-case tracking-normal text-ink'
              />
            </label>
          </>
        )}

        <label className='grid min-w-[220px] flex-1 gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>
          Search
          <input
            type='search'
            value={searchInput}
            onChange={event => setSearchInput(event.target.value)}
            maxLength={100}
            placeholder='Order, payment id or method'
            className='h-10 border border-line bg-white px-3 text-sm font-medium normal-case tracking-normal text-ink outline-none focus:border-clay focus:ring-1 focus:ring-clay'
          />
        </label>
      </div>

      {error && (
        <div
          role='alert'
          className='flex flex-wrap items-center justify-between gap-3 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'
        >
          {error}
          <button type='button' onClick={refresh} className='font-semibold underline'>
            Try again
          </button>
        </div>
      )}

      {!data && loading && (
        <div className='overflow-hidden border border-line bg-white'>
          <div className='overflow-x-auto'>
            <table className='w-full min-w-[820px] text-left text-sm'>
              <tbody className='divide-y divide-line'>
                <TableSkeleton
                  columns={['text', 'text', 'line', 'line', 'line', 'pill']}
                  rows={6}
                  label='Loading payments…'
                />
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && (
        <div
          className={`grid grid-cols-[minmax(0,1fr)] gap-6 transition-opacity ${
            loading ? 'opacity-60' : ''
          }`}
        >
          <div className='grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6'>
            <Stat
              index={0}
              label='Paid amount'
              icon={FiDollarSign}
              color='text-clay'
              value={summary.valuePaise}
              money
              note='Successful Razorpay take'
            />
            <Stat
              index={1}
              label='Paid payments'
              icon={FiCheckCircle}
              color='text-ok'
              value={summary.payments}
              note='Completed checkouts'
            />
            <Stat
              index={2}
              label='Paying customers'
              icon={FiUsers}
              color='text-ink'
              value={summary.customers}
              note='Unique payers'
            />
            <Stat
              index={3}
              label='Average payment'
              icon={FiTrendingUp}
              color='text-warn'
              value={summary.averagePaise}
              money
              note='Per successful payment'
            />
            <Stat
              index={4}
              label='Pending'
              icon={FiCreditCard}
              color='text-warn'
              value={summary.pending}
              note='Checkout started, not paid'
            />
            <Stat
              index={5}
              label='Failed'
              icon={FiXCircle}
              color='text-bad'
              value={summary.failed}
              note='Abandoned or failed'
            />
          </div>

          <div className='grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-3'>
            <ChartCard
              className='xl:col-span-2'
              index={0}
              title={metric === 'value' ? 'Payment value' : 'Number of payments'}
              subtitle={`Successful payments over time · ${periodLabel}`}
              aside={
                <div
                  role='tablist'
                  aria-label='Graph shows'
                  className='flex border border-line text-xs font-semibold'
                >
                  {[
                    ['value', 'Value'],
                    ['payments', 'Count']
                  ].map(([keyName, label]) => (
                    <button
                      key={keyName}
                      type='button'
                      role='tab'
                      aria-selected={metric === keyName}
                      onClick={() => setMetric(keyName)}
                      className={`h-8 px-3 transition-colors ${
                        metric === keyName
                          ? 'bg-ink text-ivory'
                          : 'text-ink-soft hover:bg-ivory'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              }
            >
              {points.length ? (
                metric === 'value' ? (
                  <Chart
                    points={points}
                    field='value'
                    label='Payment value over time'
                    unit={paisePerUnit()}
                    formatValue={formatMoney}
                    formatAxis={formatAxisMoney}
                  />
                ) : (
                  <Chart
                    points={points}
                    field='payments'
                    label='Payments over time'
                    type='bar'
                    isCount
                    formatValue={formatPayments}
                    formatAxis={formatAxisCount}
                  />
                )
              ) : (
                <EmptyState message='No successful payments in this period.' />
              )}
            </ChartCard>

            <ChartCard index={1} title='By method' subtitle='How customers paid'>
              {methodItems.length ? (
                <DonutChart
                  items={methodItems}
                  centerLabel='Payments'
                  formatNote={formatMoney}
                />
              ) : (
                <EmptyState message='No paid methods yet.' />
              )}
            </ChartCard>

            <ChartCard
              index={2}
              title='Payment status'
              subtitle='Created vs paid vs failed'
            >
              {statusItems.length ? (
                <DonutChart
                  items={statusItems}
                  centerLabel='Attempts'
                  formatNote={formatMoney}
                />
              ) : (
                <EmptyState message='No payment attempts yet.' />
              )}
            </ChartCard>

            <ChartCard
              index={3}
              className='xl:col-span-2'
              title='Top paying customers'
              subtitle='By successful payment value'
            >
              {data.topCustomers?.length ? (
                <BarList
                  items={data.topCustomers.map(customer => ({
                    key: String(customer.userId || customer.email),
                    label: customer.name || customer.email || 'Customer',
                    value: customer.valuePaise,
                    note: `${customer.payments} payment${
                      customer.payments === 1 ? '' : 's'
                    } · ${customer.email || ''}`
                  }))}
                  formatValue={formatMoney}
                />
              ) : (
                <EmptyState message='No customer payments yet.' />
              )}
            </ChartCard>
          </div>

          <section className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
            <header className='flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-4 sm:px-6'>
              <div>
                <h3 className='font-display font-semibold tracking-[-0.01em]'>
                  Payment transactions
                </h3>
                <p className='mt-0.5 text-xs text-ink-soft'>
                  Successful Razorpay payments · newest first
                </p>
              </div>
              <p className='text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>
                {formatNumber(data.pagination?.total || 0)} paid
              </p>
            </header>

            {data.payments.length === 0 ? (
              <EmptyState message='No successful payments match these filters.' />
            ) : (
              <div className='overflow-x-auto'>
                <table className='min-w-full text-left text-sm'>
                  <thead className='border-b border-line bg-ivory/60 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>
                    <tr>
                      <th className='px-4 py-3 sm:px-6'>Paid at</th>
                      <th className='px-4 py-3'>Order</th>
                      <th className='px-4 py-3'>Customer</th>
                      <th className='px-4 py-3'>Method</th>
                      <th className='px-4 py-3'>Razorpay ID</th>
                      <th className='px-4 py-3 text-right sm:px-6'>Amount</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-line'>
                    {data.payments.map(payment => (
                      <tr key={payment.id} className='align-top hover:bg-ivory/40'>
                        <td className='whitespace-nowrap px-4 py-4 sm:px-6'>
                          <StatusPill {...PAID}>{PAID.label}</StatusPill>
                          <p className='mt-2 text-ink-soft'>
                            {payment.paidAt ? formatDateTime(payment.paidAt) : '—'}
                          </p>
                        </td>
                        <td className='px-4 py-4 font-medium'>{payment.orderNumber}</td>
                        <td className='px-4 py-4'>
                          <p className='font-medium'>{payment.customerName || '—'}</p>
                          <p className='text-ink-soft'>{payment.customerEmail || ''}</p>
                        </td>
                        <td className='px-4 py-4 capitalize text-ink-soft'>
                          {payment.method || '—'}
                        </td>
                        <td className='break-all px-4 py-4 font-mono text-xs text-ink-soft'>
                          {payment.razorpayPaymentId || '—'}
                        </td>
                        <td className='px-4 py-4 text-right font-semibold tabular-nums sm:px-6'>
                          {formatMoney(payment.amountPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {data.pagination && data.pagination.total > 0 && (
              <Pagination
                firstRow={
                  (data.pagination.currentPage - 1) * data.pagination.limit + 1
                }
                lastRow={
                  (data.pagination.currentPage - 1) * data.pagination.limit +
                  data.payments.length
                }
                total={data.pagination.total}
                page={data.pagination.currentPage}
                totalPages={data.pagination.totalPages}
                hasPrev={data.pagination.currentPage > 1}
                hasNext={
                  data.pagination.currentPage < data.pagination.totalPages
                }
                disabled={loading}
                onPrev={() => setPage(page - 1)}
                onNext={() => setPage(page + 1)}
              />
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default AdminPaymentsPage
