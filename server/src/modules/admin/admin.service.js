import User from '../user/user.model.js'
import Seller from '../seller/seller.model.js'
import Product from '../product/product.model.js'
import Order from '../order/order.model.js'
import Review from '../review/review.model.js'
import Category from '../category/category.model.js'

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000

const parseDate = date => new Date(`${date}T00:00:00.000Z`)

export const getAdminDashboardStats = async ({ startDate, endDate }) => {
  const end = endDate ? parseDate(endDate) : new Date()
  end.setUTCHours(0, 0, 0, 0)

  const start = startDate
    ? parseDate(startDate)
    : new Date(end.getTime() - 29 * DAY_IN_MILLISECONDS)
  const endExclusive = new Date(end.getTime() + DAY_IN_MILLISECONDS)

  const [totalUsers, totalSellers, totalProducts, totalReviews, totalCategories, orderStats] =
    await Promise.all([
      User.countDocuments(),
      Seller.countDocuments(),
      Product.countDocuments(),
      Review.countDocuments(),
      Category.countDocuments(),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: start, $lt: endExclusive }
          }
        },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalOrders: { $sum: 1 },
                  totalOrderValuePaise: { $sum: '$totalPaise' },
                  averageOrderValuePaise: { $avg: '$totalPaise' }
                }
              },
              { $project: { _id: 0 } }
            ],
            daily: [
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: '%Y-%m-%d',
                      date: '$createdAt',
                      timezone: 'UTC'
                    }
                  },
                  orderCount: { $sum: 1 },
                  orderValuePaise: { $sum: '$totalPaise' }
                }
              },
              { $sort: { _id: 1 } },
              {
                $project: {
                  _id: 0,
                  date: '$_id',
                  orderCount: 1,
                  orderValuePaise: 1
                }
              }
            ],
            statuses: [
              {
                $group: {
                  _id: '$orderStatus',
                  orderCount: { $sum: 1 },
                  orderValuePaise: { $sum: '$totalPaise' }
                }
              },
              { $sort: { _id: 1 } },
              {
                $project: {
                  _id: 0,
                  status: '$_id',
                  orderCount: 1,
                  orderValuePaise: 1
                }
              }
            ]
          }
        }
      ])
    ])

  const stats = orderStats[0] || {}

  return {
    dateRange: {
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10)
    },
    totals: {
      totalUsers,
      totalSellers,
      totalProducts,
      totalReviews,
      totalCategories,
      ...(stats.summary?.[0] || {
        totalOrders: 0,
        totalOrderValuePaise: 0,
        averageOrderValuePaise: 0
      })
    },
    daily: stats.daily || [],
    orderStatuses: stats.statuses || []
  }
}
