/**
 * Seller business logic.
 *
 * Sections below:
 * 1) Apply / profile / follow
 * 2) Admin approve / reject / suspend / list
 * 3) Seller dashboard aggregations (RISKY — leave pipeline math as-is)
 * 4) Logo / profile image uploads
 *
 * Aggregation pipelines for insights and dashboards are intentionally
 * left in their original form so totals and charts stay identical.
 */
import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import User from '../user/user.model.js'
import Product from '../product/product.model.js'
import Order from '../order/order.model.js'
import ProductReview from '../product-reviews/product-review.model.js'
import Seller from './seller.model.js'
import { logger } from '../../config/logger.js'
import {
  deleteFromCloudinary,
  uploadToCloudinary
} from '../upload/upload.service.js'
import { ensureUniqueSlug } from '../../utils/slug.js'

// ----- Shared constants -----

// Counts the followers of a store (0 when there is no list)
const FOLLOWER_COUNT = { $size: { $ifNull: ['$followers', []] } }

// Orders in these statuses still count as sales for dashboard charts
const SOLD_ORDER_STATUS_FILTER = { $nin: ['cancelled', 'returned'] }

// How far back the seller insights chart looks
const INSIGHTS_LOOKBACK_DAYS = 91

// Escapes special regex characters so a search matches them literally
const escapeRegex = value => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Throws a 400 error when the seller id is not a valid ObjectId
const throwIfInvalidSellerId = sellerId => {
  if (!mongoose.isValidObjectId(sellerId)) {
    throw new ApiError(400, 'Invalid seller ID')
  }
}

// Mongo expression: prefer whole-order status after shipping, else per-seller line status
const buildSellerLineStatusExpression = () => {
  return {
    $cond: [
      {
        $and: [
          { $not: [{ $in: ['$items.sellerStatus', ['cancelled', 'delivered']] }] },
          { $in: ['$orderStatus', ['shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned']] }
        ]
      },
      '$orderStatus',
      { $ifNull: ['$items.sellerStatus', 'pending'] }
    ]
  }
}

export const applyForSeller = async ({
  userId,
  storeName,
  description,
  storeSlug,
  sellerType,
  contactName,
  contactPhone,
  contactEmail,
  storeAddress
}) => {
  const user = await User.findById(userId)

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'User is not active')
  }

  if (user.role !== 'customer') {
    throw new ApiError(403, 'User is not eligible to apply for seller')
  }

  const existingSeller = await Seller.findOne({ user: userId })
  const existingSellerId = existingSeller?._id

  const uniqueStoreSlug = await ensureUniqueSlug({
    base: storeSlug || storeName,
    exists: async candidate =>
      Boolean(
        await Seller.exists({
          storeSlug: candidate,
          ...(existingSellerId
            ? { _id: mongoose.trusted({ $ne: existingSellerId }) }
            : {})
        })
      )
  })

  if (!uniqueStoreSlug) {
    throw new ApiError(400, 'Could not generate a store slug')
  }

  if (existingSeller?.approvalStatus === 'rejected') {
    existingSeller.set({
      storeName,
      description,
      storeSlug: uniqueStoreSlug,
      sellerType,
      contactName,
      contactPhone,
      contactEmail,
      storeAddress,
      approvalStatus: 'pending',
      reviewedAt: null,
      resubmittedAt: new Date()
    })

    return existingSeller.save()
  }

  if (existingSeller) {
    throw new ApiError(409, 'User already has a seller profile')
  }

  const seller = await Seller.create({
    user: userId,
    storeName,
    description,
    storeSlug: uniqueStoreSlug,
    sellerType,
    contactName,
    contactPhone,
    contactEmail,
    storeAddress,
    approvalStatus: 'pending'
  })

  return seller
}

// Loads the seller profile linked to a user account
export const getSellerByUserId = async userId => {
  const seller = await Seller.findOne({ user: userId })

  if (!seller) {
    throw new ApiError(404, 'Seller profile not found')
  }

  return seller
}

// Applies a follow/unfollow update and returns the new follower count
const applySellerFollowUpdate = async (sellerId, mongoUpdate) => {
  throwIfInvalidSellerId(sellerId)

  const seller = await Seller.findOneAndUpdate(
    { _id: sellerId, approvalStatus: 'approved' },
    mongoUpdate,
    { new: true }
  ).select('_id')

  if (!seller) {
    throw new ApiError(404, 'Approved store not found')
  }

  const aggregationRows = await Seller.aggregate([
    { $match: { _id: seller._id } },
    { $project: { _id: 1, followerCount: FOLLOWER_COUNT } }
  ])

  if (!aggregationRows[0]) {
    throw new ApiError(404, 'Store not found')
  }

  return aggregationRows[0]
}

// Adds the user to a store's followers list
export const followSeller = async ({ sellerId, userId }) => {
  return applySellerFollowUpdate(sellerId, { $addToSet: { followers: userId } })
}

// Removes the user from a store's followers list
export const unfollowSeller = async ({ sellerId, userId }) => {
  return applySellerFollowUpdate(sellerId, { $pull: { followers: userId } })
}

// Lists approved stores the user follows
export const getFollowedStores = async userId => {
  const stores = await Seller.aggregate([
    {
      $match: {
        followers: new mongoose.Types.ObjectId(userId),
        approvalStatus: 'approved'
      }
    },
    {
      $project: {
        storeName: 1,
        storeSlug: 1,
        description: 1,
        sellerType: 1,
        storeAddress: 1,
        logo: 1,
        profileImage: 1,
        followerCount: FOLLOWER_COUNT
      }
    },
    { $sort: { storeName: 1, _id: 1 } }
  ])

  return stores
}

// Paginated follower list for the signed-in seller's store
export const getMySellerFollowers = async ({ sellerId, page = 1, limit = 20, search }) => {
  const seller = await Seller.findById(sellerId).select('+followers').lean()

  if (!seller) {
    throw new ApiError(404, 'Seller not found')
  }

  let followerIds = seller.followers || []

  if (search) {
    const matchingUserIds = await User.find({
      _id: mongoose.trusted({ $in: followerIds }),
      name: new RegExp(escapeRegex(search), 'i')
    }).distinct('_id')

    const matchingIdSet = new Set()
    for (const userId of matchingUserIds) {
      matchingIdSet.add(String(userId))
    }

    const filteredFollowerIds = []
    for (const followerId of followerIds) {
      if (matchingIdSet.has(String(followerId))) {
        filteredFollowerIds.push(followerId)
      }
    }
    followerIds = filteredFollowerIds
  }

  const totalFollowers = followerIds.length
  const followerIdsForPage = followerIds.slice((page - 1) * limit, page * limit)
  const users = await User.find({ _id: mongoose.trusted({ $in: followerIdsForPage }) })
    .select('name')
    .lean()

  const usersById = new Map()
  for (const user of users) {
    usersById.set(String(user._id), user)
  }

  const followers = []
  for (const followerId of followerIdsForPage) {
    const user = usersById.get(String(followerId))
    if (user) {
      followers.push(user)
    }
  }

  return {
    followers,
    pagination: {
      page,
      limit,
      totalFollowers,
      totalPages: Math.ceil(totalFollowers / limit),
      hasNextPage: page * limit < totalFollowers,
      hasPrevPage: page > 1
    }
  }
}

// ========== 2) Admin approval ==========

// Promotes a pending seller application and upgrades the owner to the seller role.
// RISK: transaction must update Seller + User together — do not split casually.
export const approveSeller = async sellerId => {
  throwIfInvalidSellerId(sellerId)

  const session = await mongoose.startSession()

  try {
    let approvedSeller = null

    await session.withTransaction(async () => {
      approvedSeller = await Seller.findOneAndUpdate(
        { _id: sellerId, approvalStatus: 'pending' },
        { $set: { approvalStatus: 'approved', reviewedAt: new Date(), rejectionReason: '' } },
        { new: true, runValidators: true, session }
      )

      if (!approvedSeller) {
        throw new ApiError(409, 'Seller application does not exist or is not pending')
      }

      const updatedUser = await User.findOneAndUpdate(
        { _id: approvedSeller.user, status: 'active', role: 'customer' },
        { $set: { role: 'seller' } },
        { new: true, runValidators: true, session }
      )

      if (!updatedUser) {
        throw new ApiError(409, 'Seller owner is unavailable or cannot be promoted')
      }
    })

    return approvedSeller
  } finally {
    await session.endSession()
  }
}

// Moves a seller from one approval status to another when the current status matches
const updateSellerApprovalStatus = async (
  sellerId,
  fromStatus,
  toStatus,
  conflictMessage,
  extraSetFields = {}
) => {
  throwIfInvalidSellerId(sellerId)

  const seller = await Seller.findOneAndUpdate(
    { _id: sellerId, approvalStatus: fromStatus },
    { $set: { approvalStatus: toStatus, ...extraSetFields } },
    { new: true, runValidators: true }
  )

  if (!seller) {
    throw new ApiError(409, conflictMessage)
  }

  return seller
}

// Rejects a pending seller application with a reason
export const rejectSeller = async (sellerId, reason) => {
  return updateSellerApprovalStatus(
    sellerId,
    'pending',
    'rejected',
    'Seller application does not exist or is not pending',
    { rejectionReason: reason, reviewedAt: new Date() }
  )
}

// Suspends an approved seller account
export const suspendSeller = async sellerId => {
  return updateSellerApprovalStatus(
    sellerId,
    'approved',
    'suspended',
    'Seller does not exist or is not currently approved'
  )
}

// Everything the admin needs to review one application
export const getSellerById = async sellerId => {
  throwIfInvalidSellerId(sellerId)

  const seller = await Seller.findById(sellerId)
    .populate('user', 'name email role status profileImage createdAt')
    .lean()

  if (!seller) {
    throw new ApiError(404, 'Seller application not found')
  }

  const productCount = await Product.countDocuments({ seller: seller._id })

  return { seller, productCount }
}

// Lists seller applications waiting for admin review
export const getPendingSellers = async () => {
  const sellers = await Seller.find({ approvalStatus: 'pending' })
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()

  return sellers
}

// Paginated seller list for admin with optional search and filters
export const getSellers = async ({ page, limit, search, approvalStatus, sortBy, order }) => {
  const filter = {}

  if (approvalStatus) {
    filter.approvalStatus = approvalStatus
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i')
    const ownerIds = await User.find({ $or: [{ name: pattern }, { email: pattern }] }).distinct('_id')
    filter.$or = [{ storeName: pattern }, { user: mongoose.trusted({ $in: ownerIds }) }]
  }

  let sortDirection = -1
  if (order === 'asc') {
    sortDirection = 1
  }

  const sort = {}
  sort[sortBy] = sortDirection
  sort._id = -1

  const skip = (page - 1) * limit

  const [sellers, totalSellers] = await Promise.all([
    Seller.find(filter)
      .populate('user', 'name email status')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Seller.countDocuments(filter)
  ])

  return {
    sellers,
    pagination: {
      page,
      limit,
      totalSellers,
      totalPages: Math.ceil(totalSellers / limit),
      hasNextPage: page * limit < totalSellers,
      hasPrevPage: page > 1
    }
  }
}

// High-level seller counts and recent signups for the admin dashboard
export const getSellerDashboardStats = async () => {
  const aggregationRows = await Seller.aggregate([
    {
      $facet: {
        totalSellers: [{ $count: 'count' }],
        approvalStatistics: [
          { $group: { _id: '$approvalStatus', total: { $sum: 1 } } },
          { $sort: { total: -1 } }
        ],
        recentSellers: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $limit: 5 },
          {
            $project: {
              storeName: 1,
              sellerType: 1,
              storeAddress: 1,
              approvalStatus: 1,
              createdAt: 1
            }
          }
        ]
      }
    }
  ])

  const stats = aggregationRows[0]
  let totalSellers = 0

  if (stats.totalSellers[0]) {
    totalSellers = stats.totalSellers[0].count
  }

  return {
    totalSellers,
    approvalStatistics: stats.approvalStatistics,
    recentSellers: stats.recentSellers
  }
}

// ========== 3) Seller dashboard (aggregation pipelines — keep math identical) ==========

// Runs order aggregations used for seller insight charts
const fetchSellerOrderInsightReports = async (sellerId, sinceDate, lineStatusExpression) => {
  const orderReports = await Order.aggregate([
    { $match: { 'items.seller': sellerId } },
    { $unwind: '$items' },
    { $match: { 'items.seller': sellerId } },
    {
      $facet: {
        daily: [
          {
            $match: {
              orderStatus: SOLD_ORDER_STATUS_FILTER,
              'items.sellerStatus': { $ne: 'cancelled' },
              createdAt: { $gte: sinceDate }
            }
          },
          {
            $group: {
              _id: '$_id',
              date: {
                $first: {
                  $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' }
                }
              },
              valuePaise: { $sum: '$items.lineTotalPaise' },
              units: { $sum: '$items.quantity' }
            }
          },
          {
            $group: {
              _id: '$date',
              orders: { $sum: 1 },
              valuePaise: { $sum: '$valuePaise' },
              units: { $sum: '$units' }
            }
          }
        ],
        statuses: [
          { $group: { _id: '$_id', status: { $first: lineStatusExpression } } },
          { $group: { _id: '$status', total: { $sum: 1 } } }
        ],
        topProducts: [
          {
            $match: {
              orderStatus: SOLD_ORDER_STATUS_FILTER,
              'items.sellerStatus': { $ne: 'cancelled' }
            }
          },
          {
            $group: {
              _id: '$items.product',
              name: { $first: '$items.productName' },
              units: { $sum: '$items.quantity' },
              valuePaise: { $sum: '$items.lineTotalPaise' }
            }
          },
          { $sort: { valuePaise: -1, _id: 1 } },
          { $limit: 5 }
        ]
      }
    }
  ])

  return orderReports[0] || {}
}

// Loads average rating across the seller's visible product reviews
const fetchSellerProductRatingSummary = async productIds => {
  const ratings = await ProductReview.aggregate([
    { $match: { productId: { $in: productIds }, isHidden: false } },
    { $group: { _id: null, average: { $avg: '$rating' }, total: { $sum: 1 } } }
  ])

  return { average: ratings[0]?.average || 0, total: ratings[0]?.total || 0 }
}

// Attaches a product image URL to each top-selling row
const attachImagesToTopProducts = async (topProducts, productImageRows) => {
  const imagesByProductId = new Map()
  for (const product of productImageRows) {
    imagesByProductId.set(String(product._id), product)
  }

  const topProductsWithImages = []
  for (const item of topProducts) {
    const product = imagesByProductId.get(String(item._id))
    const imageUrl = product?.images?.[0]?.url || null
    topProductsWithImages.push({ ...item, image: imageUrl })
  }

  return topProductsWithImages
}

// Extra numbers for the seller dashboard: sales trends, statuses, top products, ratings, followers
const getSellerInsights = async sellerId => {
  const sinceDate = new Date(Date.now() - INSIGHTS_LOOKBACK_DAYS * 24 * 60 * 60 * 1000)
  const lineStatusExpression = buildSellerLineStatusExpression()

  const [orderReport, productIds, followerReports] = await Promise.all([
    fetchSellerOrderInsightReports(sellerId, sinceDate, lineStatusExpression),
    Product.find({ seller: sellerId }).distinct('_id'),
    Seller.aggregate([
      { $match: { _id: sellerId } },
      { $project: { total: FOLLOWER_COUNT } }
    ])
  ])

  const topProducts = orderReport.topProducts || []
  const topProductIds = []
  for (const item of topProducts) {
    topProductIds.push(item._id)
  }

  const [ratingSummary, productImageRows] = await Promise.all([
    fetchSellerProductRatingSummary(productIds),
    Product.find({ _id: mongoose.trusted({ $in: topProductIds }) })
      .select('images')
      .lean()
  ])

  const dailyRows = orderReport.daily || []
  const daily = []
  for (const dayRow of dailyRows) {
    const { _id: date, ...rest } = dayRow
    daily.push({ date, ...rest })
  }

  return {
    daily,
    statusCounts: orderReport.statuses || [],
    topProducts: attachImagesToTopProducts(topProducts, productImageRows),
    rating: ratingSummary,
    followers: followerReports[0]?.total || 0
  }
}

// Aggregates product inventory stats for the seller dashboard
const aggregateSellerProductDashboard = async sellerId => {
  const productReports = await Product.aggregate([
    { $match: { seller: sellerId } },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalProducts: { $sum: 1 },
              activeProducts: {
                $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
              },
              draftProducts: {
                $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] }
              },
              lowStockProducts: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$status', 'active'] },
                        { $eq: ['$trackInventory', true] },
                        { $lte: ['$stockQuantity', 5] }
                      ]
                    },
                    1,
                    0
                  ]
                }
              },
              outOfStockProducts: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$status', 'active'] },
                        { $eq: ['$trackInventory', true] },
                        { $lte: ['$stockQuantity', 0] }
                      ]
                    },
                    1,
                    0
                  ]
                }
              }
            }
          }
        ],
        lowStockProducts: [
          {
            $match: {
              status: 'active',
              trackInventory: true,
              stockQuantity: { $lte: 5 }
            }
          },
          { $sort: { stockQuantity: 1, createdAt: -1 } },
          { $limit: 5 },
          { $project: { title: 1, slug: 1, stockQuantity: 1 } }
        ]
      }
    }
  ])

  return productReports[0] || {}
}

// Aggregates order stats and recent orders for the seller dashboard
const aggregateSellerOrderDashboard = async sellerId => {
  const orderReports = await Order.aggregate([
    { $match: { 'items.seller': sellerId } },
    { $unwind: '$items' },
    { $match: { 'items.seller': sellerId } },
    {
      $group: {
        _id: '$_id',
        orderNumber: { $first: '$orderNumber' },
        createdAt: { $first: '$createdAt' },
        estimatedDeliveryAt: { $first: '$estimatedDeliveryAt' },
        orderStatus: { $first: '$orderStatus' },
        paymentStatus: { $first: '$paymentStatus' },
        customerName: { $first: '$shippingAddress.fullName' },
        sellerStatus: { $first: { $ifNull: ['$items.sellerStatus', 'pending'] } },
        sellerValuePaise: { $sum: '$items.lineTotalPaise' },
        itemsOrdered: { $sum: '$items.quantity' }
      }
    },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              pendingOrders: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$sellerStatus', 'pending'] },
                        { $not: [{ $in: ['$orderStatus', ['cancelled', 'returned']] }] }
                      ]
                    },
                    1,
                    0
                  ]
                }
              },
              orderValuePaise: {
                $sum: {
                  $cond: [
                    {
                      $or: [
                        { $in: ['$orderStatus', ['cancelled', 'returned']] },
                        { $eq: ['$sellerStatus', 'cancelled'] }
                      ]
                    },
                    0,
                    '$sellerValuePaise'
                  ]
                }
              }
            }
          }
        ],
        orderStatuses: [
          { $match: { orderStatus: { $nin: ['cancelled', 'returned'] } } },
          { $group: { _id: '$sellerStatus', total: { $sum: 1 } } },
          { $sort: { _id: 1 } }
        ],
        recentOrders: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $limit: 5 },
          {
            $project: {
              orderNumber: 1,
              createdAt: 1,
              estimatedDeliveryAt: 1,
              orderStatus: 1,
              paymentStatus: 1,
              customerName: 1,
              sellerStatus: 1,
              sellerValuePaise: 1,
              itemsOrdered: 1
            }
          }
        ]
      }
    }
  ])

  return orderReports[0] || {}
}

// Full seller workspace dashboard: inventory, orders, and insight charts
export const getMySellerDashboard = async sellerId => {
  const [productReport, orderReport, insights] = await Promise.all([
    aggregateSellerProductDashboard(sellerId),
    aggregateSellerOrderDashboard(sellerId),
    getSellerInsights(sellerId)
  ])

  const productStats = productReport.summary?.[0] || {}
  const orderStats = orderReport.summary?.[0] || {}

  return {
    stats: {
      totalProducts: productStats.totalProducts || 0,
      activeProducts: productStats.activeProducts || 0,
      draftProducts: productStats.draftProducts || 0,
      lowStockProducts: productStats.lowStockProducts || 0,
      outOfStockProducts: productStats.outOfStockProducts || 0,
      totalOrders: orderStats.totalOrders || 0,
      pendingOrders: orderStats.pendingOrders || 0,
      orderValuePaise: orderStats.orderValuePaise || 0
    },
    orderStatuses: orderReport.orderStatuses || [],
    recentOrders: orderReport.recentOrders || [],
    lowStockProducts: productReport.lowStockProducts || [],
    ...insights
  }
}

// ========== 4) Store images (Cloudinary) ==========

// Deletes a Cloudinary file and logs failures without throwing
const deleteCloudinaryFileSafely = async (publicId, errorMessage) => {
  try {
    await deleteFromCloudinary(publicId)
  } catch (error) {
    logger.error({ err: error, publicId }, errorMessage)
  }
}

// Uploads a new store image field and removes the previous file when present
const updateSellerImage = async ({ sellerId, file, field, folder, label }) => {
  if (!file || !file.buffer) {
    throw new ApiError(400, `${label} image is required`)
  }

  const seller = await Seller.findById(sellerId)

  if (!seller) {
    throw new ApiError(404, 'Seller not found')
  }

  const image = await uploadToCloudinary(file.buffer, folder)
  let oldPublicId = null

  if (seller[field]) {
    oldPublicId = seller[field].publicId
  }

  try {
    seller[field] = image
    await seller.save()
  } catch (error) {
    await deleteCloudinaryFileSafely(image.publicId, 'Failed to clean up uploaded seller image')
    throw error
  }

  if (oldPublicId) {
    await deleteCloudinaryFileSafely(oldPublicId, 'Failed to delete previous seller image')
  }

  return seller
}

// Replaces the seller store logo image
export const updateSellerLogo = async ({ sellerId, file }) => {
  return updateSellerImage({
    sellerId,
    file,
    field: 'logo',
    folder: 'markethub/sellers',
    label: 'Seller logo'
  })
}

// Replaces the seller store profile image
export const updateSellerProfileImage = async ({ sellerId, file }) => {
  return updateSellerImage({
    sellerId,
    file,
    field: 'profileImage',
    folder: 'markethub/sellers/profile-images',
    label: 'Seller profile'
  })
}