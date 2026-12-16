import User from '../user/user.model.js'
import Seller from '../seller/seller.model.js'
import Product from '../product/product.model.js'
import Order from '../order/order.model.js'
import Review from '../review/review.model.js'
import Category from '../category/category.model.js'

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000

// '2026-01-31' -> a date at midnight (UTC)
const parseDate = date => {
  return new Date(`${date}T00:00:00.000Z`)
}

// Date -> '2026-01-31'
const formatDate = date => {
  return date.toISOString().slice(0, 10)
}

// The three reports made from the orders
const summaryReport = [
  {
    $group: {
      _id: null, // null = all orders together
      totalOrders: { $sum: 1 },
      totalOrderValuePaise: { $sum: '$totalPaise' },
      averageOrderValuePaise: { $avg: '$totalPaise' }
    }
  },
  { $project: { _id: 0 } }
]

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

export const getAdminDashboardStats = async ({ startDate, endDate }) => {
  const { start, end } = getDateRange(startDate, endDate)
  const dayAfterEnd = new Date(end.getTime() + DAY_IN_MILLISECONDS)

  // Promise.all runs all these queries at the same time, which is faster
  const [totalUsers, totalSellers, totalProducts, totalReviews, totalCategories, orderStats] =
    await Promise.all([
      User.countDocuments(),
      Seller.countDocuments(),
      Product.countDocuments(),
      Review.countDocuments(),
      Category.countDocuments(),
      Order.aggregate([
        { $match: { createdAt: { $gte: start, $lt: dayAfterEnd } } },
        // $facet makes several reports from the same orders
        { $facet: { summary: summaryReport, daily: dailyReport, statuses: statusReport } }
      ])
    ])

  const stats = orderStats[0] || {}

  // Zeros when there are no orders
  let summary = {
    totalOrders: 0,
    totalOrderValuePaise: 0,
    averageOrderValuePaise: 0
  }

  if (stats.summary && stats.summary[0]) {
    summary = stats.summary[0]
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
      ...summary
    },
    daily: stats.daily || [],
    orderStatuses: stats.statuses || []
  }
}
