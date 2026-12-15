import { FiBriefcase, FiDollarSign, FiShoppingCart, FiUsers } from 'react-icons/fi'

// Look of every dashboard card
export const CARD_CLASS =
  'border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'

// Numbers kept on each graph point (see buildSeries)
export const SERIES_FIELDS = ['orders', 'value', 'users', 'applications']

// Rings use text-* classes as their colour
export const STATUS_COLORS = {
  pending: 'text-warn',
  confirmed: 'text-clay',
  processing: 'text-ink',
  shipped: 'text-ok/55',
  out_for_delivery: 'text-clay/50',
  delivered: 'text-ok',
  cancelled: 'text-bad',
  returned: 'text-bad/50'
}

export const APPLICATION_COLORS = {
  approved: 'text-ok',
  pending: 'text-warn',
  rejected: 'text-bad',
  suspended: 'text-ink-soft'
}

export const ROLE_COLORS = { customer: 'text-clay', seller: 'text-ok', admin: 'text-ink' }

// The four big cards at the top
export const KPI_CARDS = [
  { key: 'revenue', label: 'Order value', icon: FiDollarSign, color: 'text-clay', note: 'All sellers, all statuses', money: true },
  { key: 'orders', label: 'Orders', icon: FiShoppingCart, color: 'text-ink', note: 'Placed in the period' },
  { key: 'users', label: 'New users', icon: FiUsers, color: 'text-ok', note: 'Registered in the period' },
  { key: 'applications', label: 'Seller applications', icon: FiBriefcase, color: 'text-warn', note: 'Sent in the period' }
]
