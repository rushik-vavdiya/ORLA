import User from '../user/user.model.js'
import Seller from '../seller/seller.model.js'
import Product from '../product/product.model.js'
import Order from '../order/order.model.js'
import Review from '../review/review.model.js'
import Category from '../category/category.model.js'

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000

const EMPTY_ORDER_SUMMARY = {
  totalOrders: 0,
  totalOrderValuePaise: 0,
  averageOrderValuePaise: 0
}

// Parses an ISO date string into midnight UTC
const parseDate = date => {
  return new Date(`${date}T00:00:00.000Z`)
}

// Formats a Date as YYYY-MM-DD in UTC
const formatDate = date => {
  return date.toISOString().slice(0, 10)
}

// Aggregation pipeline: one row of order totals in the date range
const summaryReport = [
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

// Aggregation pipeline: orders grouped by calendar day (UTC)
const dailyReport = [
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

// Aggregation pipeline: orders grouped by status
const statusReport = [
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

// The dates to report on. Without dates: the last 30 days.
const getDateRange = (startDate, endDate) => {
  let end = new Date()

  if (endDate) {
    end = parseDate(endDate)
  }

  end.setUTCHours(0, 0, 0, 0)

  let start = new Date(end.getTime() - 29 * DAY_IN_MILLISECONDS)

  if (startDate) {
    start = parseDate(startDate)
  }

  return { start, end }
}

// Admin dashboard counts and order analytics for a date range
export const getAdminDashboardStats = async ({ startDate, endDate }) => {
  const { start, end } = getDateRange(startDate, endDate)
  const dayAfterEnd = new Date(end.getTime() + DAY_IN_MILLISECONDS)

  const [totalUsers, totalSellers, totalProducts, totalReviews, totalCategories, orderStats] =
    await Promise.all([
      User.countDocuments(),
      Seller.countDocuments(),
      Product.countDocuments(),
      Review.countDocuments(),
      Category.countDocuments(),
      Order.aggregate([
        { $match: { createdAt: { $gte: start, $lt: dayAfterEnd } } },
        { $facet: { summary: summaryReport, daily: dailyReport, statuses: statusReport } }
      ])
    ])

  const orderAggregate = orderStats[0] || {}

  let orderSummary = { ...EMPTY_ORDER_SUMMARY }

  if (orderAggregate.summary && orderAggregate.summary[0]) {
    orderSummary = orderAggregate.summary[0]
  }

  return {
    dateRange: {
      startDate: formatDate(start),
      endDate: formatDate(end)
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