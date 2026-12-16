import { Link } from 'react-router-dom'
import {
  FiAlertTriangle,
  FiArrowDownRight,
  FiArrowRight,
  FiArrowUpRight,
  FiBox,
  FiCheckCircle,
  FiEdit3,
  FiPackage,
  FiShoppingBag,
  FiShoppingCart,
  FiStar,
  FiTag,
  FiTrendingUp,
  FiUsers
} from 'react-icons/fi'
import { formatPaise } from '@shared/utils/formatPrice.js'
import { SELLER_BASE_PATH } from '../../config/navigation.js'
import { buildDays, change, total } from '../../utils/dashboard.js'
import { cardClass } from './Panel.jsx'

const formatNumber = value => (value || 0).toLocaleString('en-IN')

// Jobs waiting for the seller. A card turns quiet once its job is done.
export const TodoCards = ({ stats }) => {
  const todos = [
    { label: 'Orders to confirm', count: stats.pendingOrders, to: 'orders', icon: FiShoppingCart, tone: 'text-clay' },
    { label: 'Out of stock', count: stats.outOfStockProducts, to: 'inventory', icon: FiAlertTriangle, tone: 'text-bad' },
    // The server counts sold-out products as low stock too
    { label: 'Running low', count: stats.lowStockProducts - stats.outOfStockProducts, to: 'inventory', icon: FiPackage, tone: 'text-warn' },
    { label: 'Drafts to publish', count: stats.draftProducts, to: 'products', icon: FiEdit3, tone: 'text-ink' }
  ]

  return (
    <div>
      <h2 className='mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>To do</h2>
      <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {todos.map(({ label, count, to, icon: Icon, tone }) => {
          const done = !count
          const Mark = done ? FiCheckCircle : Icon

          return (
            <Link
              key={label}
              to={`${SELLER_BASE_PATH}/${to}`}
              className={`group flex items-center gap-3 p-4 transition-colors hover:border-ink ${cardClass}`}
            >
              <span className={`grid size-10 shrink-0 place-items-center rounded-full bg-current/10 ${done ? 'text-ok' : tone}`}>
                <Mark aria-hidden='true' className='size-[18px]' />
              </span>
              <span className='min-w-0 flex-1'>
                <span className='block text-sm font-medium'>{label}</span>
                <span className='block text-xs text-ink-soft'>{done ? 'All done' : `${formatNumber(count)} waiting`}</span>
              </span>
              <FiArrowRight aria-hidden='true' className='size-4 text-ink-soft transition-transform group-hover:translate-x-1' />
            </Link>
          )
        })}
      </div>
    </div>
  )
}

const Trend = ({ value }) => {
  if (value === null) return <span className='text-ink-soft'>No earlier sales to compare</span>

  const up = value >= 0
  const Arrow = up ? FiArrowUpRight : FiArrowDownRight

  return (
    <span className='text-ink-soft'>
      <span className={`mr-1 inline-flex items-center gap-0.5 font-semibold ${up ? 'text-ok' : 'text-bad'}`}>
        <Arrow aria-hidden='true' className='size-3.5' />
        {Math.abs(value)}%
      </span>
      vs the 30 days before
    </span>
  )
}

// Sales figures for the last 30 days, compared with the 30 days before
export const SalesCards = ({ daily }) => {
  const now = buildDays(daily, 30)
  const before = buildDays(daily, 30, 30)
  const sum = (points, field) => total(points, field)
  const average = points => (sum(points, 'orders') ? sum(points, 'valuePaise') / sum(points, 'orders') : 0)

  const cards = [
    { label: 'Sales', icon: FiTrendingUp, value: formatPaise(sum(now, 'valuePaise')), trend: change(sum(now, 'valuePaise'), sum(before, 'valuePaise')) },
    { label: 'Orders', icon: FiShoppingBag, value: formatNumber(sum(now, 'orders')), trend: change(sum(now, 'orders'), sum(before, 'orders')) },
    { label: 'Average order', icon: FiTag, value: formatPaise(average(now)), trend: change(average(now), average(before)) },
    { label: 'Items sold', icon: FiBox, value: formatNumber(sum(now, 'units')), trend: change(sum(now, 'units'), sum(before, 'units')) }
  ]

  return (
    <div>
      <h2 className='mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Last 30 days</h2>
      <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {cards.map(({ label, icon: Icon, value, trend }) => (
          <article key={label} className={`p-5 ${cardClass}`}>
            <div className='flex items-center justify-between gap-3'>
              <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>{label}</p>
              <Icon aria-hidden='true' className='size-[18px] text-clay' />
            </div>
            <p className='mt-3 break-words font-display text-[1.75rem] font-semibold leading-tight tracking-[-0.03em] tabular-nums'>{value}</p>
            <p className='mt-2 text-xs'><Trend value={trend} /></p>
          </article>
        ))}
      </div>
    </div>
  )
}

// Totals about the whole store
export const StoreStrip = ({ stats, rating, followers }) => {
  const items = [
    { label: 'All-time sales', value: formatPaise(stats.orderValuePaise), note: `${formatNumber(stats.totalOrders)} orders`, to: 'orders', icon: FiTrendingUp },
    { label: 'Active products', value: formatNumber(stats.activeProducts), note: `${formatNumber(stats.totalProducts)} in total`, to: 'products', icon: FiBox },
    { label: 'Product rating', value: rating.total ? `${rating.average.toFixed(1)} / 5` : '—', note: `${formatNumber(rating.total)} reviews`, to: 'reviews/products', icon: FiStar },
    { label: 'Followers', value: formatNumber(followers), note: 'People following your store', to: 'followers', icon: FiUsers }
  ]

  return (
    <div className={`grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x ${cardClass}`}>
      {items.map(({ label, value, note, to, icon: Icon }) => (
        <Link key={label} to={`${SELLER_BASE_PATH}/${to}`} className='flex items-center gap-3 p-4 transition-colors hover:bg-ivory'>
          <Icon aria-hidden='true' className='size-5 shrink-0 text-ink-soft' />
          <span className='min-w-0'>
            <span className='block text-xs text-ink-soft'>{label}</span>
            <span className='block break-words font-display text-lg font-semibold tabular-nums'>{value}</span>
            <span className='block text-xs text-ink-soft'>{note}</span>
          </span>
        </Link>
      ))}
    </div>
  )
}
