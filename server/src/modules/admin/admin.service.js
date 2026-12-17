import User from '../user/user.model.js'
import Seller from '../seller/seller.model.js'
import Product from '../product/product.model.js'
import Order from '../order/order.model.js'
import Review from '../review/review.model.js'
import Category from '../category/category.model.js'

/**
 * Admin dashboard: site-wide counts plus order analytics for a date window.
 * Money fields are in paise (1 rupee = 100 paise).
 */

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000

const EMPTY_ORDER_SUMMARY = {
  totalOrders: 0,
  totalOrderValuePaise: 0,
  averageOrderValuePaise: 0
}

const parseUtcDateOnly = dateString => {
  return new Date(`${dateString}T00:00:00.000Z`)
}

const toDateOnlyString = date => {
  return date.toISOString().slice(0, 10)
}

/** MongoDB stages: one row of order totals in the matched date range */
const orderSummaryStages = [
  {
    $group: {
      _id: null,
      totalOrders: { $sum: 1 },
      totalOrderValuePaise: { $sum: '$totalPaise' },
      averageOrderValuePaise: { $avg: '$totalPaise' }
    }
  },
  { $project: { _id: 0 } }
]

/** MongoDB stages: orders grouped by calendar day (UTC) */
const ordersByDayStages = [
  {
    $group: {
      _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } },
      orderCount: { $sum: 1 },
      orderValuePaise: { $sum: '$totalPaise' }
    }
  },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, date: '$_id', orderCount: 1, orderValuePaise: 1 } }
]

/** MongoDB stages: orders grouped by orderStatus */
const ordersByStatusStages = [
  {
    $group: {
      _id: '$orderStatus',
      orderCount: { $sum: 1 },
      orderValuePaise: { $sum: '$totalPaise' }
    }
  },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, status: '$_id', orderCount: 1, orderValuePaise: 1 } }
]

/**
 * Picks start/end (UTC midnight).
 * No dates → last 30 days ending today (UTC).
 * Both dates → inclusive range from startDate through endDate.
 */
const getDateRange = (startDate, endDate) => {
  let end = new Date()

  if (endDate) {
    end = parseUtcDateOnly(endDate)
  }

  end.setUTCHours(0, 0, 0, 0)

  let start = new Date(end.getTime() - 29 * DAY_IN_MILLISECONDS)

  if (startDate) {
    start = parseUtcDateOnly(startDate)
  }

  return { start, end }
}

export const getAdminDashboardStats = async ({ startDate, endDate }) => {
  const { start, end } = getDateRange(startDate, endDate)
  const dayAfterEnd = new Date(end.getTime() + DAY_IN_MILLISECONDS)

  const [
    totalUsers,
    totalSellers,
    totalProducts,
    totalReviews,
    totalCategories,
    orderStats
  ] = await Promise.all([
    User.countDocuments(),
    Seller.countDocuments(),
    Product.countDocuments(),
    Review.countDocuments(),
    Category.countDocuments(),
    Order.aggregate([
      { $match: { createdAt: { $gte: start, $lt: dayAfterEnd } } },
      {
        $facet: {
          summary: orderSummaryStages,
          daily: ordersByDayStages,
          statuses: ordersByStatusStages
        }
      }
    ])
  ])

  const orderAggregate = orderStats[0] || {}

  let orderSummary = { ...EMPTY_ORDER_SUMMARY }

  if (orderAggregate.summary?.[0]) {
    orderSummary = orderAggregate.summary[0]
  }

  return {
    dateRange: {
      startDate: toDateOnlyString(start),
      endDate: toDateOnlyString(end)
    },
    totals: {
      totalUsers,
      totalSellers,
      totalProducts,
      totalReviews,
      totalCategories,
      ...orderSummary
    },
    daily: orderAggregate.daily || [],
    orderStatuses: orderAggregate.statuses || []
  }
}