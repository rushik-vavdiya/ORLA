import { useEffect, useState } from 'react'
import { FiSearch, FiX } from 'react-icons/fi'
import { PAYMENTS, PERIODS, STATUSES } from '../../utils/orders.js'

const selectClass = 'h-10 w-full min-w-0 border border-line bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none'
const labelClass = 'grid gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-soft'

// Period, status, payment and order-number search. Everything applies at once.
const OrderFilters = ({ filters, onChange, onReset, dirty }) => {
  const [search, setSearch] = useState(filters.search)

  // Wait for a pause in typing before searching
  useEffect(() => {
    if (search === filters.search) return undefined
    const timer = setTimeout(() => onChange({ search }), 350)
    return () => clearTimeout(timer)
  }, [search, filters.search, onChange])

  return (
    <div className='grid grid-cols-2 items-end gap-x-3 gap-y-3 border border-line bg-white p-3 sm:flex sm:flex-wrap sm:gap-x-4 sm:[&_select]:w-auto sm:[&_input[type=date]]:w-auto'>
      <label className={labelClass}>
        Period
        <select value={filters.period} onChange={event => onChange({ period: event.target.value })} className={selectClass}>
          {PERIODS.map(period => (
            <option key={period.key} value={period.key}>{period.label}</option>
          ))}
        </select>
      </label>

      {filters.period === 'custom' && (
        <>
          <label className={labelClass}>
            From
            <input type='date' value={filters.startDate} max={filters.endDate || undefined} onChange={event => onChange({ startDate: event.target.value })} className={selectClass} />
          </label>
          <label className={labelClass}>
            To
            <input type='date' value={filters.endDate} min={filters.startDate || undefined} onChange={event => onChange({ endDate: event.target.value })} className={selectClass} />
          </label>
        </>
      )}

      <label className={labelClass}>
        Order status
        <select value={filters.status} onChange={event => onChange({ status: event.target.value })} className={selectClass}>
          <option value=''>All statuses</option>
          {STATUSES.map(status => (
            <option key={status.key} value={status.key}>{status.label}</option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Payment
        <select value={filters.paymentStatus} onChange={event => onChange({ paymentStatus: event.target.value })} className={selectClass}>
          <option value=''>All payments</option>
          {PAYMENTS.map(payment => (
            <option key={payment.key} value={payment.key}>{payment.label}</option>
          ))}
        </select>
      </label>

      <label className={`${labelClass} col-span-2 sm:min-w-[200px] sm:flex-1`}>
        Find an order
        <span className='relative block'>
          <FiSearch aria-hidden='true' className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft' />
          <input
            type='search'
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder='Order number…'
            className={`${selectClass} w-full pl-9 font-normal normal-case tracking-normal`}
          />
        </span>
      </label>

      {dirty && (
        <button type='button' onClick={onReset} className='col-span-2 inline-flex h-10 items-center justify-center gap-1.5 px-3 text-xs font-semibold text-ink-soft hover:text-ink sm:col-span-1'>
          <FiX aria-hidden='true' className='size-4' />
          Reset
        </button>
      )}
    </div>
  )
}

export default OrderFilters
