import { FiBox, FiCheckCircle, FiDollarSign, FiShoppingCart, FiTrendingUp, FiUsers } from 'react-icons/fi'
import { CARD_CLASS } from '../../config/dashboard.js'
import { formatNumber, formatMoney } from '../../utils/formatters.js'
import AnimatedNumber from '../dashboard/AnimatedNumber.jsx'

const Stat = ({ label, icon: Icon, color, value, money, note, index }) => (
  <article className={`dash-rise min-w-0 ${CARD_CLASS} p-4 sm:p-5`} style={{ '--delay': `${index * 60}ms` }}>
    <div className='flex items-start justify-between gap-3'>
      <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft sm:text-[11px] sm:tracking-[0.14em]'>{label}</p>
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

// The six numbers at the top
const OrderStats = ({ summary }) => {
  const paidShare = summary.valuePaise ? Math.round((summary.paidPaise / summary.valuePaise) * 100) : 0

  const stats = [
    { label: 'Orders', icon: FiShoppingCart, color: 'text-ink', value: summary.orders, note: 'Matching the filters' },
    { label: 'Order value', icon: FiDollarSign, color: 'text-clay', value: summary.valuePaise, money: true, note: 'All statuses' },
    { label: 'Paid', icon: FiCheckCircle, color: 'text-ok', value: summary.paidPaise, money: true, note: `${paidShare}% of order value` },
    { label: 'Average order', icon: FiTrendingUp, color: 'text-warn', value: summary.averagePaise, money: true, note: 'Per order' },
    { label: 'Items sold', icon: FiBox, color: 'text-clay', value: summary.items, note: 'Units across orders' },
    { label: 'Customers', icon: FiUsers, color: 'text-ok', value: summary.customers, note: 'Who ordered' }
  ]

  return (
    <div className='grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6'>
      {stats.map((stat, index) => (
        <Stat key={stat.label} {...stat} index={index} />
      ))}
    </div>
  )
}

export default OrderStats
