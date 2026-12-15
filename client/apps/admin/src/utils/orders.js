// Helpers for the admin Orders page. Dates are 'YYYY-MM-DD' strings (UTC), like the API.

const DAY = 24 * 60 * 60 * 1000
const parseKey = key => new Date(`${key}T00:00:00.000Z`)
const toKey = date => date.toISOString().slice(0, 10)

export const todayKey = () => toKey(new Date())

export const PERIODS = [
  { key: '7', label: 'Last 7 days' },
  { key: '30', label: 'Last 30 days' },
  { key: '90', label: 'Last 90 days' },
  { key: 'year', label: 'This year' },
  { key: 'all', label: 'All time' },
  { key: 'custom', label: 'Custom dates' }
]

// The date range of a period choice, or {} for all time
export const periodRange = (period, custom) => {
  const today = todayKey()

  if (period === 'all') return {}
  if (period === 'year') return { startDate: `${today.slice(0, 4)}-01-01`, endDate: today }
  if (period === 'custom') {
    return custom.startDate && custom.endDate && custom.startDate <= custom.endDate ? custom : {}
  }

  return { startDate: toKey(new Date(parseKey(today).getTime() - (Number(period) - 1) * DAY)), endDate: today }
}

export const STATUSES = [
  { key: 'pending', label: 'Pending', color: 'text-warn', pill: 'bg-warn/15 text-warn', dot: 'bg-warn' },
  { key: 'confirmed', label: 'Confirmed', color: 'text-clay', pill: 'bg-clay/15 text-clay', dot: 'bg-clay' },
  { key: 'processing', label: 'Processing', color: 'text-ink', pill: 'bg-ink/10 text-ink', dot: 'bg-ink' },
  { key: 'shipped', label: 'Shipped', color: 'text-ok/55', pill: 'bg-ok/10 text-ok', dot: 'bg-ok/60' },
  { key: 'out_for_delivery', label: 'Out for delivery', color: 'text-clay/50', pill: 'bg-clay/10 text-clay', dot: 'bg-clay/60' },
  { key: 'delivered', label: 'Delivered', color: 'text-ok', pill: 'bg-ok/15 text-ok', dot: 'bg-ok' },
  { key: 'cancelled', label: 'Cancelled', color: 'text-bad', pill: 'bg-bad/15 text-bad', dot: 'bg-bad' },
  { key: 'returned', label: 'Returned', color: 'text-bad/50', pill: 'bg-bad/10 text-bad', dot: 'bg-bad/60' }
]

export const PAYMENTS = [
  { key: 'paid', label: 'Paid', color: 'text-ok', pill: 'bg-ok/15 text-ok', dot: 'bg-ok' },
  { key: 'pending', label: 'Unpaid', color: 'text-warn', pill: 'bg-warn/15 text-warn', dot: 'bg-warn' },
  { key: 'failed', label: 'Failed', color: 'text-bad', pill: 'bg-bad/15 text-bad', dot: 'bg-bad' },
  { key: 'refunded', label: 'Refunded', color: 'text-ink-soft', pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft' }
]

export const statusOf = key => STATUSES.find(item => item.key === key) || STATUSES[0]
export const paymentOf = key => PAYMENTS.find(item => item.key === key) || PAYMENTS[1]

const shortDay = key =>
  parseKey(key).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const fullDay = key =>
  parseKey(key).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

// Graph points: one per day (gaps filled with zero), or one per month for long ranges
export const buildPoints = (daily, range) => {
  if (!daily.length) return []

  const start = range.startDate || daily[0].date
  const end = range.endDate || daily[daily.length - 1].date
  const byDate = new Map(daily.map(row => [row.date, row]))
  const days = Math.round((parseKey(end) - parseKey(start)) / DAY) + 1

  if (days <= 92) {
    return Array.from({ length: days }, (_, index) => {
      const key = toKey(new Date(parseKey(start).getTime() + index * DAY))
      const row = byDate.get(key)

      return { label: shortDay(key), fullLabel: fullDay(key), orders: row?.orders ?? 0, value: row?.valuePaise ?? 0 }
    })
  }

  const months = new Map()
  for (let index = 0; index < days; index++) {
    const key = toKey(new Date(parseKey(start).getTime() + index * DAY))
    const monthKey = key.slice(0, 7)
    const row = byDate.get(key)
    const month = months.get(monthKey) || { orders: 0, value: 0 }

    month.orders += row?.orders ?? 0
    month.value += row?.valuePaise ?? 0
    months.set(monthKey, month)
  }

  return [...months].map(([monthKey, month]) => {
    const date = parseKey(`${monthKey}-01`)

    return {
      label: date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
      fullLabel: date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
      ...month
    }
  })
}
