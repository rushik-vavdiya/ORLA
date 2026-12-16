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

// Counts the followers of a store (0 when there is no list)
const FOLLOWER_COUNT = { $size: { $ifNull: ['$followers', []] } }

// Makes characters like . * ? normal text, so a search matches them as typed
const escapeRegex = value => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const checkSellerId = sellerId => {
  if (!mongoose.isValidObjectId(sellerId)) {
    throw new ApiError(400, 'Invalid seller ID')
  }
}

// A customer asks to become a seller
export const applyForSeller = async ({
  userId,
  storeName,
  description,
  storeSlug,
  sellerType,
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

  // A rejected applicant may correct the details and apply again. The last
  // rejection reason is kept, so the admin can check that it was addressed.
  if (existingSeller?.approvalStatus === 'rejected') {
    existingSeller.set({
      storeName,
      description,
      storeSlug,
      sellerType,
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
    storeSlug,
    sellerType,
    storeAddress,
    approvalStatus: 'pending'
  })

  return seller
}

export const getSellerByUserId = async userId => {
  const seller = await Seller.findOne({ user: userId })

  if (!seller) {
    throw new ApiError(404, 'Seller profile not found')
  }

  return seller
}

// ---------- Following stores ----------

// update adds or removes the user from the followers list
const updateSellerFollow = async (sellerId, update) => {
  checkSellerId(sellerId)

  const seller = await Seller.findOneAndUpdate(
    { _id: sellerId, approvalStatus: 'approved' },
    update,
    { new: true }
  ).select('_id')

  if (!seller) {
    throw new ApiError(404, 'Approved store not found')
  }

  const rows = await Seller.aggregate([
    { $match: { _id: seller._id } },
    { $project: { _id: 1, followerCount: FOLLOWER_COUNT } }
  ])

  if (!rows[0]) {
    throw new ApiError(404, 'Store not found')
  }

  return rows[0]
}

export const followSeller = async ({ sellerId, userId }) => {
  // $addToSet adds the user only once
  return updateSellerFollow(sellerId, { $addToSet: { followers: userId } })
}

export const unfollowSeller = async ({ sellerId, userId }) => {
  // $pull removes the user from the list
  return updateSellerFollow(sellerId, { $pull: { followers: userId } })
}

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

export const getMySellerFollowers = async ({ sellerId, page = 1, limit = 20, search }) => {
  const seller = await Seller.findById(sellerId).select('+followers').lean()

  if (!seller) {
    throw new ApiError(404, 'Seller not found')
  }

  let followerIds = seller.followers || []

  if (search) {
    const matches = await User.find({
      _id: mongoose.trusted({ $in: followerIds }),
      name: new RegExp(escapeRegex(search), 'i')
    }).distinct('_id')
    const matched = new Set(matches.map(String))
    followerIds = followerIds.filter(id => matched.has(String(id)))
  }

  const totalFollowers = followerIds.length
  const pageIds = followerIds.slice((page - 1) * limit, page * limit)
  const users = await User.find({ _id: mongoose.trusted({ $in: pageIds }) }).select('name').lean()
  const usersById = new Map(users.map(user => [String(user._id), user]))

  return {
    followers: pageIds
      .map(id => usersById.get(String(id)))
      .filter(Boolean),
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

// ---------- Admin ----------

export const approveSeller = async sellerId => {
  checkSellerId(sellerId)

  // A transaction: both steps are saved together, or none of them
  const session = await mongoose.startSession()

  try {
    let approvedSeller = null

    await session.withTransaction(async () => {
      // Step 1: approve a pending application
      approvedSeller = await Seller.findOneAndUpdate(
        { _id: sellerId, approvalStatus: 'pending' },
        { $set: { approvalStatus: 'approved', reviewedAt: new Date(), rejectionReason: '' } },
        { new: true, runValidators: true, session }
      )

      if (!approvedSeller) {
        throw new ApiError(409, 'Seller application does not exist or is not pending')
      }

      // Step 2: change the owner from customer to seller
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

// Changes a store from one approval status to another
const changeApprovalStatus = async (sellerId, fromStatus, toStatus, errorMessage, extra = {}) => {
  checkSellerId(sellerId)

  const seller = await Seller.findOneAndUpdate(
    { _id: sellerId, approvalStatus: fromStatus },
    { $set: { approvalStatus: toStatus, ...extra } },
    { new: true, runValidators: true }
  )

  if (!seller) {
    throw new ApiError(409, errorMessage)
  }

  return seller
}

export const rejectSeller = async (sellerId, reason) => {
  return changeApprovalStatus(
    sellerId,
    'pending',
    'rejected',
    'Seller application does not exist or is not pending',
    { rejectionReason: reason, reviewedAt: new Date() }
  )
}

export const suspendSeller = async sellerId => {
  return changeApprovalStatus(
    sellerId,
    'approved',
    'suspended',
    'Seller does not exist or is not currently approved'
  )
}

// Everything the admin needs to review one application
export const getSellerById = async sellerId => {
  checkSellerId(sellerId)

  const seller = await Seller.findById(sellerId)
    .populate('user', 'name email role status profileImage createdAt')
    .lean()

  if (!seller) {
    throw new ApiError(404, 'Seller application not found')
  }

  const productCount = await Product.countDocuments({ seller: seller._id })

  return { seller, productCount }
}

export const getPendingSellers = async () => {
  const sellers = await Seller.find({ approvalStatus: 'pending' })
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()

  return sellers
}

export const getSellers = async ({ page, limit, search, approvalStatus, sortBy, order }) => {
  const filter = {}

  if (approvalStatus) {
    filter.approvalStatus = approvalStatus
  }

  if (search) {
    // Match the store name, or the name or email of its owner
    const pattern = new RegExp(escapeRegex(search), 'i') // i = ignore capitals
    const ownerIds = await User.find({ $or: [{ name: pattern }, { email: pattern }] }).distinct('_id')
    filter.$or = [{ storeName: pattern }, { user: mongoose.trusted({ $in: ownerIds }) }]
  }

  // 1 = smallest first, -1 = biggest first
  const sort = {}
  sort[sortBy] = order === 'asc' ? 1 : -1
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

export const getSellerDashboardStats = async () => {
  // $facet makes three reports with one query
  const rows = await Seller.aggregate([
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

  const stats = rows[0]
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

// Extra numbers for the seller's dashboard: sales per day, order statuses,
// best sellers, review rating and followers
const getSellerInsights = async sellerId => {
  const since = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000)
  // Shipped and later is set on the whole order, earlier steps by each seller
  const status = {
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
  const sold = { $nin: ['cancelled', 'returned'] }

  const [orderReports, productIds, followerReports] = await Promise.all([
    Order.aggregate([
      { $match: { 'items.seller': sellerId } },
      { $unwind: '$items' },
      { $match: { 'items.seller': sellerId } },
      {
        $facet: {
          daily: [
            { $match: { orderStatus: sold, 'items.sellerStatus': { $ne: 'cancelled' }, createdAt: { $gte: since } } },
            // One row per order first, so an order with two items counts once
            {
              $group: {
                _id: '$_id',
                date: { $first: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } } },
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
            { $group: { _id: '$_id', status: { $first: status } } },
            { $group: { _id: '$status', total: { $sum: 1 } } }
          ],
          topProducts: [
            { $match: { orderStatus: sold, 'items.sellerStatus': { $ne: 'cancelled' } } },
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
    ]),
    Product.find({ seller: sellerId }).distinct('_id'),
    Seller.aggregate([
      { $match: { _id: sellerId } },
      { $project: { total: FOLLOWER_COUNT } }
    ])
  ])

  const report = orderReports[0] || {}
  const topProducts = report.topProducts || []

  const [ratings, images] = await Promise.all([
    ProductReview.aggregate([
      { $match: { productId: { $in: productIds }, isHidden: false } },
      { $group: { _id: null, average: { $avg: '$rating' }, total: { $sum: 1 } } }
    ]),
    Product.find({ _id: mongoose.trusted({ $in: topProducts.map(item => item._id) }) })
      .select('images')
      .lean()
  ])

  return {
    daily: (report.daily || []).map(({ _id, ...day }) => ({ date: _id, ...day })),
    statusCounts: report.statuses || [],
    topProducts: topProducts.map(item => ({
      ...item,
      image: images.find(product => String(product._id) === String(item._id))?.images?.[0]?.url || null
    })),
    rating: { average: ratings[0]?.average || 0, total: ratings[0]?.total || 0 },
    followers: followerReports[0]?.total || 0
  }
}

export const getMySellerDashboard = async sellerId => {
  const [productReports, orderReports, insights] = await Promise.all([
    Product.aggregate([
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
    ]),
    Order.aggregate([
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
    ]),
    getSellerInsights(sellerId)
  ])

  const productReport = productReports[0] || {}
  const orderReport = orderReports[0] || {}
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

// ---------- Store images ----------

const removeFile = async (publicId, errorMessage) => {
  try {
    await deleteFromCloudinary(publicId)
  } catch (error) {
    logger.error({ err: error, publicId }, errorMessage)
  }
}

// field is 'logo' or 'profileImage'. Uploads the new image and removes the old one.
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
    await removeFile(image.publicId, 'Failed to clean up uploaded seller image')
    throw error
  }

  if (oldPublicId) {
    await removeFile(oldPublicId, 'Failed to delete previous seller image')
  }

  return seller
}

export const updateSellerLogo = async ({ sellerId, file }) => {
  return updateSellerImage({
    sellerId,
    file,
    field: 'logo',
    folder: 'markethub/sellers',
    label: 'Seller logo'
  })
}

export const updateSellerProfileImage = async ({ sellerId, file }) => {
  return updateSellerImage({
    sellerId,
    file,
    field: 'profileImage',
    folder: 'markethub/sellers/profile-images',
    label: 'Seller profile'
  })
}
