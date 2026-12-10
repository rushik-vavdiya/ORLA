import { SERIES_FIELDS, APPLICATION_COLORS, ROLE_COLORS, STATUS_COLORS } from '../config/dashboard.js'
import { buildSeries, mergeDailyRows } from './dashboard.js'

const sameRange = (a, b) => Boolean(a && b) && a.startDate === b.startDate && a.endDate === b.endDate

const dayOf = item => item.createdAt.slice(0, 10)

// { approved: 3, pending: 1 }
const countBy = (items, field) =>
  items.reduce((counts, item) => ({ ...counts, [item[field]]: (counts[item[field]] || 0) + 1 }), {})

const toRingItems = (counts, colors) =>
  Object.entries(counts).map(([key, value]) => ({
    key,
    label: key.replaceAll('_', ' '),
    value,
    color: colors[key] || 'text-ink-soft'
  }))

// Turns the raw API data into everything the dashboard shows.
// Returns null until the first stats have loaded.
// Trends are only filled in when the comparison data belongs to the selected period.
export const buildDashboardView = ({ range, stats, previousStats, signups }) => {
  if (!stats) return null

  const period = stats.dateRange
  const isCurrent = sameRange(period, range)
  const totals = stats.totals

  const previousTotals =
    isCurrent && sameRange(previousStats?.dateRange, range.previous) ? previousStats.totals : null

  const signupsMatch =
    isCurrent &&
    sameRange(signups?.range, { startDate: range.previous.startDate, endDate: range.endDate })

  const inPeriod = item => dayOf(item) >= period.startDate && dayOf(item) <= period.endDate
  const before = item => dayOf(item) < period.startDate

  const users = (signups?.users ?? []).filter(inPeriod)
  const applications = (signups?.sellers ?? []).filter(inPeriod)

  const points = buildSeries(period, mergeDailyRows({ orders: stats.daily, users, sellers: applications }), SERIES_FIELDS)
  const spark = field => points.map(point => point[field])

  const countOf = status => stats.orderStatuses.find(item => item.status === status)?.orderCount ?? 0
  const applicationCounts = countBy(applications, 'approvalStatus')

  return {
    label: range.label,
    compareLabel: range.previous.label,
    points,

    kpis: {
      revenue: { value: totals.totalOrderValuePaise, previous: previousTotals?.totalOrderValuePaise ?? null, spark: spark('value') },
      orders: { value: totals.totalOrders, previous: previousTotals?.totalOrders ?? null, spark: spark('orders') },
      users: {
        value: users.length,
        previous: signupsMatch ? signups.users.filter(before).length : null,
        spark: spark('users')
      },
      applications: {
        value: applications.length,
        previous: signupsMatch ? signups.sellers.filter(before).length : null,
        spark: spark('applications')
      }
    },

    average: { value: totals.averageOrderValuePaise, previous: previousTotals?.averageOrderValuePaise ?? null },
    delivered: countOf('delivered'),
    cancelledOrReturned: countOf('cancelled') + countOf('returned'),

    totalOrders: totals.totalOrders,
    newUsers: users.length,
    totalApplications: applications.length,

    statusItems: stats.orderStatuses.map(item => ({
      key: item.status,
      label: item.status.replaceAll('_', ' '),
      value: item.orderCount,
      note: item.orderValuePaise,
      color: STATUS_COLORS[item.status] || 'text-ink-soft'
    })),
    applicationItems: toRingItems(applicationCounts, APPLICATION_COLORS),
    roleItems: toRingItems(countBy(users, 'role'), ROLE_COLORS),

    store: [
      { label: 'Customers', value: totals.totalUsers },
      { label: 'Sellers', value: totals.totalSellers },
      { label: 'Products', value: totals.totalProducts },
      { label: 'Categories', value: totals.totalCategories },
      { label: 'Reviews', value: totals.totalReviews }
    ]
  }
}
