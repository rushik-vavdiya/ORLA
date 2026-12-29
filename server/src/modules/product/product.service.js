import mongoose from 'mongoose'
import Product from './product.model.js'
import Category from '../category/category.model.js'
import { checkActiveCategories } from '../category/category.service.js'
import { attachVariants, CARD_VARIANT_FIELDS } from '../variants/variant.service.js'
import Variant from '../variants/variant.model.js'
import Seller from '../seller/seller.model.js'
import Order from '../order/order.model.js'
import ProductReview from '../product-reviews/product-review.model.js'
import SellerReview from '../seller-reviews/seller-review.model.js'
import { getSellerReviewSummary } from '../seller-reviews/seller-review.service.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  ensureUniqueSlug,
  generateSlug,
  lastSlugFromPath
} from '../../utils/slug.js'



const PRODUCT_STATUSES = ['draft', 'active', 'archived']
const SELLER_FIELDS = 'storeName storeSlug storeAddress.city'
const PRODUCT_PAGE_SELLER_FIELDS =
  'storeName storeSlug description sellerType storeAddress.city logo.url'
const CATEGORY_FIELDS = 'name slug'
const SELLER_PRODUCT_FIELDS =
  'title slug status categories images sku pricePaise compareAtPricePaise stockQuantity trackInventory createdAt'

const LIST_FIELDS =
  'seller title slug description categories images sku pricePaise compareAtPricePaise stockQuantity trackInventory createdAt'

const FOLLOWER_COUNT = { $size: { $ifNull: ['$followers', []] } }

const RATING_GROUP = {
  $group: { _id: '$productId', average: { $avg: '$rating' }, count: { $sum: 1 } }
}
const VISIBLE_REVIEW_FILTER = { isHidden: mongoose.trusted({ $ne: true }) }

const OUT_OF_STOCK = { trackInventory: true, stockQuantity: 0 }

const PRIOR_REVIEWS = 4
const PRIOR_RATING = 3.5

const MIN_REVIEWS_TO_RANK = 5

const QUERY_CACHE_MS = 60 * 1000
let ratingsCache = { savedAt: 0, map: null }
let categoryCache = { savedAt: 0, rows: null }

// Builds a MongoDB $in filter from an array of ids (trusted for driver safety).
const buildMongoInFilter = values => {
  return mongoose.trusted({ $in: values })
}

// Escapes special regex characters so user search text is matched literally.
const escapeRegex = value => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Indexes documents by string _id for fast lookup.
const indexDocumentsById = documents => {
  const byId = new Map()

  for (const document of documents) {
    byId.set(String(document._id), document)
  }

  return byId
}

// Builds standard list pagination metadata from page, limit, and total count.
const buildPagination = (page, limit, totalProducts) => {
  return {
    page,
    limit,
    totalProducts,
    totalPages: Math.ceil(totalProducts / limit),
    hasNextPage: page * limit < totalProducts,
    hasPrevPage: page > 1
  }
}

// Loads one product owned by the seller or throws 404.
const findSellerProduct = async (productId, sellerId) => {
  const product = await Product.findOne({ _id: productId, seller: sellerId })

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  return product
}

const getAllRatingsMap = async () => {
  if (ratingsCache.map && Date.now() - ratingsCache.savedAt < QUERY_CACHE_MS) {
    return ratingsCache.map
  }

  const aggregationResults = await ProductReview.aggregate([
    { $match: VISIBLE_REVIEW_FILTER },
    RATING_GROUP
  ])

  const ratingsByProductId = new Map()

  for (const row of aggregationResults) {
    ratingsByProductId.set(String(row._id), {
      rating: Math.round(row.average * 10) / 10,
      reviewCount: row.count
    })
  }

  ratingsCache = { savedAt: Date.now(), map: ratingsByProductId }
  return ratingsByProductId
}

const getActiveCategoryRows = async () => {
  if (categoryCache.rows && Date.now() - categoryCache.savedAt < QUERY_CACHE_MS) {
    return categoryCache.rows
  }

  const rows = await Category.find()
    .select('_id path slug name status')
    .lean()

  categoryCache = { savedAt: Date.now(), rows }
  return rows
}

// Aggregates average rating and review count per product id.
const getRatingsByProductId = async productIds => {
  const ratingsByProductId = new Map()

  if (!productIds.length) {
    return ratingsByProductId
  }

  const allRatings = await getAllRatingsMap()

  for (const productId of productIds) {
    const summary = allRatings.get(String(productId))

    if (summary) {
      ratingsByProductId.set(String(productId), summary)
    }
  }

  return ratingsByProductId
}

// Merges rating and reviewCount onto each product object.
const attachRatingsToProducts = async products => {
  const productIds = []

  for (const product of products) {
    productIds.push(product._id)
  }

  const ratingsByProductId = await getRatingsByProductId(productIds)
  const withRatings = []

  for (const product of products) {
    const summary = ratingsByProductId.get(String(product._id)) || {
      rating: 0,
      reviewCount: 0
    }

    withRatings.push({
      ...product,
      rating: summary.rating,
      reviewCount: summary.reviewCount
    })
  }

  return withRatings
}

// Bayesian-style score so few reviews do not dominate the sort order.
const computeWeightedRatingScore = (average, reviewCount) => {
  if (!reviewCount) {
    return 0
  }

  return (average * reviewCount + PRIOR_RATING * PRIOR_REVIEWS) / (reviewCount + PRIOR_REVIEWS)
}

// Picks the first image and optional hover image for product cards (same colour group).
const pickProductCardImages = (images = []) => {
  const firstImage = images[0]

  if (!firstImage) {
    return []
  }

  let urlPrefix = ''

  if (firstImage.url.includes('-image-')) {
    urlPrefix = `${firstImage.url.split('-image-')[0]}-image-`
  }

  const sameColourImages = []

  for (const image of images) {
    if (image.url.startsWith(urlPrefix)) {
      sameColourImages.push(image)
    }
  }

  const lastSameColourImage = sameColourImages[sameColourImages.length - 1]

  if (lastSameColourImage && lastSameColourImage.url !== firstImage.url) {
    return [firstImage, lastSameColourImage]
  }

  return [firstImage]
}

export const createProduct = async ({ sellerId, productData }) => {
  await checkActiveCategories(productData.categories)

  const slug = await ensureUniqueSlug({
    base: productData.slug || productData.title,
    exists: async candidate =>
      Boolean(await Product.exists({ seller: sellerId, slug: candidate }))
  })

  if (!slug) {
    throw new ApiError(400, 'Could not generate a product slug')
  }

  const product = await Product.create({
    ...productData,
    slug,
    seller: sellerId,
    status: 'draft'
  })

  return product
}

// Stock at or below this counts as low for the seller catalog filters
const LOW_STOCK = 5

const stockRange = level => (level === 'out' ? { $lte: 0 } : { $gte: 1, $lte: LOW_STOCK })

// Matches products where a variant, or the product itself, is low / out of stock
const stockCondition = async (sellerId, level) => {
  const productIds = await Variant.distinct('productId', {
    sellerId: sellerId,
    stock: mongoose.trusted(stockRange(level))
  })

  return [
    { _id: mongoose.trusted({ $in: productIds }) },
    { stockQuantity: mongoose.trusted(stockRange(level)) }
  ]
}

/**
 * Builds the seller catalog base filter (seller + optional title search).
 */
const buildSellerCatalogBaseFilter = (sellerId, search) => {
  const base = { seller: sellerId }

  if (search) {
    base.title = new RegExp(escapeRegex(search), 'i')
  }

  return base
}

/**
 * Applies low/out stock $or onto a copy of the base filter when requested.
 */
const applySellerStockFilter = (baseFilter, stock, lowCondition, outCondition) => {
  const filter = { ...baseFilter }

  if (stock === 'low') {
    filter.$or = lowCondition
  }

  if (stock === 'out') {
    filter.$or = outCondition
  }

  return filter
}

// Paginated seller catalog with optional title search and stock filter (low / out).
// stockSummary counts the low and out-of-stock products for the filter buttons.
export const getSellerProducts = async ({ sellerId, page = 1, limit = 10, search, stock }) => {
  const baseFilter = buildSellerCatalogBaseFilter(sellerId, search)

  const [lowCondition, outCondition] = await Promise.all([
    stockCondition(sellerId, 'low'),
    stockCondition(sellerId, 'out')
  ])

  const filter = applySellerStockFilter(baseFilter, stock, lowCondition, outCondition)

  const [products, totalProducts, low, out] = await Promise.all([
    Product.find(filter)
      .select(SELLER_PRODUCT_FIELDS)
      .populate('categories', CATEGORY_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
    Product.countDocuments({ ...baseFilter, $or: lowCondition }),
    Product.countDocuments({ ...baseFilter, $or: outCondition })
  ])

  return {
    products: await attachVariants(products),
    pagination: buildPagination(page, limit, totalProducts),
    stockSummary: { low, out }
  }
}

// Single seller product by id with variants attached.
export const getSellerProductById = async ({ productId, sellerId }) => {
  const product = await Product.findOne({ _id: productId, seller: sellerId })
    .populate('categories', CATEGORY_FIELDS)
    .lean()

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  const productsWithVariants = await attachVariants([product])

  return productsWithVariants[0]
}

// Adds follower count, active product count, and review summary on the seller object.
const attachSellerPageStats = async seller => {
  const [followerRows, productCount, reviewSummary] = await Promise.all([
    Seller.aggregate([
      { $match: { _id: seller._id } },
      { $project: { followerCount: FOLLOWER_COUNT } }
    ]),
    Product.countDocuments({ seller: seller._id, status: 'active' }),
    getSellerReviewSummary(seller._id)
  ])

  seller.followerCount = 0

  if (followerRows[0]) {
    seller.followerCount = followerRows[0].followerCount
  }

  seller.productCount = productCount
  seller.averageRating = reviewSummary.averageRating
  seller.reviewCount = reviewSummary.reviewCount
}

// Public active product page by slug with seller stats and variants.
export const getPublicProductBySlug = async slug => {
  const product = await Product.findOne({ slug: slug, status: 'active' })
    .populate('seller', PRODUCT_PAGE_SELLER_FIELDS)
    .populate('categories', CATEGORY_FIELDS)
    .lean()

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  const variantsPromise = attachVariants([product])

  if (product.seller) {
    await Promise.all([
      attachSellerPageStats(product.seller),
      variantsPromise
    ])
  }

  const productsWithVariants = await variantsPromise

  return productsWithVariants[0]
}

export const updateProduct = async ({ productId, sellerId, updateData }) => {
  if (updateData.categories) {
    await checkActiveCategories(updateData.categories)
  }

  const product = await findSellerProduct(productId, sellerId)

  if (Object.prototype.hasOwnProperty.call(updateData, 'stockQuantity')) {
    const hasVariants = await Variant.exists({
      productId: product._id,
      sellerId: sellerId
    })

    if (hasVariants) {
      throw new ApiError(400, 'Update stock on the individual product variants')
    }
  }

  if (updateData.slug) {
    updateData.slug = generateSlug(updateData.slug)

    if (!updateData.slug) {
      throw new ApiError(400, 'Could not generate a product slug')
    }

    const slugTaken = await Product.exists({
      seller: sellerId,
      slug: updateData.slug,
      _id: mongoose.trusted({ $ne: product._id })
    })

    if (slugTaken) {
      throw new ApiError(400, 'Product with this slug already exists')
    }
  }

  Object.assign(product, updateData)
  await product.save()

  return product
}

// Changes draft, active, or archived status with activation requirements.
export const changeProductStatus = async ({ productId, sellerId, status }) => {
  if (!PRODUCT_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${PRODUCT_STATUSES.join(', ')}`)
  }

  const product = await findSellerProduct(productId, sellerId)

  if (product.status === status) {
    throw new ApiError(400, `Product is already ${status}`)
  }

  if (status === 'active') {
    if (product.images.length === 0) {
      throw new ApiError(400, 'At least one product image is required')
    }

    await checkActiveCategories(product.categories, 'Product contains inactive categories')

    product.publishedAt = new Date()
  }

  product.status = status
  await product.save({ validateModifiedOnly: true })

  return product
}

// Approved sellers that have at least one active product, with review summaries.
export const getProductSellers = async () => {
  const sellerIds = await Product.distinct('seller', { status: 'active' })

  const sellers = await Seller.aggregate([
    { $match: { _id: buildMongoInFilter(sellerIds), approvalStatus: 'approved' } },
    {
      $lookup: {
        from: SellerReview.collection.name,
        localField: '_id',
        foreignField: 'sellerId',
        pipeline: [
          { $match: VISIBLE_REVIEW_FILTER },
          {
            $group: {
              _id: null,
              averageRating: { $avg: '$rating' },
              reviewCount: { $sum: 1 }
            }
          }
        ],
        as: 'reviewSummary'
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
        followerCount: FOLLOWER_COUNT,
        averageRating: {
          $round: [{ $ifNull: [{ $arrayElemAt: ['$reviewSummary.averageRating', 0] }, 0] }, 1]
        },
        reviewCount: { $ifNull: [{ $arrayElemAt: ['$reviewSummary.reviewCount', 0] }, 0] }
      }
    },
    { $sort: { storeName: 1, _id: 1 } }
  ])

  return sellers
}

// Aggregation sub-pipeline: three newest active products per seller with one image each.
const buildNewestProductsPerSellerPipeline = () => {
  return [
    { $match: { status: 'active' } },
    { $sort: { publishedAt: -1, _id: -1 } },
    { $limit: 3 },
    {
      $lookup: {
        from: Category.collection.name,
        localField: 'categories',
        foreignField: '_id',
        pipeline: [{ $project: { name: 1 } }],
        as: 'categoryDetails'
      }
    },
    {
      $project: {
        title: 1,
        slug: 1,
        pricePaise: 1,
        categories: '$categoryDetails',
        images: { $slice: ['$images', 1] }
      }
    }
  ]
}

// Aggregation sub-pipeline: approved seller card fields for featured groups.
const buildApprovedSellerCardPipeline = () => {
  return [
    { $match: { approvalStatus: 'approved' } },
    {
      $project: {
        storeName: 1,
        storeSlug: 1,
        'storeAddress.city': 1,
        followerCount: FOLLOWER_COUNT
      }
    }
  ]
}

// Each approved store with up to three newest active products.
export const getFeaturedSellerGroups = async () => {
  const groups = await Product.aggregate([
    { $match: { status: 'active', seller: { $ne: null } } },
    { $group: { _id: '$seller' } },
    {
      $lookup: {
        from: Product.collection.name,
        localField: '_id',
        foreignField: 'seller',
        pipeline: buildNewestProductsPerSellerPipeline(),
        as: 'products'
      }
    },
    {
      $lookup: {
        from: Seller.collection.name,
        localField: '_id',
        foreignField: '_id',
        pipeline: buildApprovedSellerCardPipeline(),
        as: 'seller'
      }
    },
    { $unwind: '$seller' },
    { $sort: { 'seller.storeName': 1 } },
    { $project: { _id: 0, seller: 1, products: 1 } }
  ])

  return groups
}

// Top four products with a compare-at price higher than the sale price.
export const getFeaturedOffers = async () => {
  const offers = await Product.aggregate([
    {
      $match: {
        status: 'active',
        pricePaise: { $gt: 0 },
        compareAtPricePaise: { $type: 'number' }
      }
    },
    { $match: { $expr: { $gt: ['$compareAtPricePaise', '$pricePaise'] } } },
    { $sort: { compareAtPricePaise: -1, _id: -1 } },
    { $limit: 4 },
    {
      $project: {
        title: 1,
        slug: 1,
        description: 1,
        pricePaise: 1,
        compareAtPricePaise: 1,
        seller: 1,
        images: { $slice: ['$images', 1] }
      }
    },
    {
      $lookup: {
        from: Seller.collection.name,
        localField: 'seller',
        foreignField: '_id',
        pipeline: [{ $project: { storeName: 1 } }],
        as: 'seller'
      }
    },
    { $unwind: '$seller' }
  ])

  return offers
}

// Loads products in pick order and returns rating-enriched card rows.
const fetchProductCardsInOrder = async productPicks => {
  const productIds = []

  for (const pick of productPicks) {
    productIds.push(pick.id)
  }

  const [products, variantLists] = await Promise.all([
    Product.find({ _id: buildMongoInFilter(productIds) })
      .select(LIST_FIELDS)
      .populate('seller', SELLER_FIELDS)
      .populate('categories', CATEGORY_FIELDS)
      .lean(),
    attachVariants(
      productIds.map(id => ({ _id: id })),
      CARD_VARIANT_FIELDS
    )
  ])

  const productsById = indexDocumentsById(products)
  const variantsByProductId = indexDocumentsById(variantLists)
  const cards = []

  for (const pick of productPicks) {
    const product = productsById.get(String(pick.id))

    if (product) {
      cards.push({
        ...product,
        ...pick.extra,
        images: pickProductCardImages(product.images),
        variants: variantsByProductId.get(String(pick.id)).variants
      })
    }
  }

  return attachRatingsToProducts(cards)
}

// Collects category ids under a top-level path (e.g. women, men).
const collectCategoryTreeIds = (categories, topPath) => {
  const categoryIds = []

  for (const category of categories) {
    const isUnderPath =
      category.path === topPath || category.path?.startsWith(`${topPath}/`)

    if (isUnderPath) {
      categoryIds.push(category._id)
    }
  }

  return categoryIds
}

// Newest active product per seller within categories, optionally excluding some ids.
const findNewestProductPerSeller = async (categoryIds, excludeProductIds = []) => {
  if (!categoryIds.length) {
    return []
  }

  const rows = await Product.aggregate([
    {
      $match: {
        status: 'active',
        categories: { $in: categoryIds },
        _id: { $nin: excludeProductIds }
      }
    },
    { $sort: { createdAt: -1, _id: -1 } },
    { $group: { _id: '$seller', productId: { $first: '$_id' }, createdAt: { $first: '$createdAt' } } },
    { $sort: { createdAt: -1, productId: -1 } }
  ])

  return rows
}

/**
 * Interleaves women/men newest-per-seller rows into card picks.
 * Same order as before: women[i], then men[i], for each index.
 */
const buildAlternatingAudiencePicks = (womenRows, menRows) => {
  const productPicks = []
  const maxRowCount = Math.max(womenRows.length, menRows.length)

  for (let index = 0; index < maxRowCount; index++) {
    if (womenRows[index]) {
      productPicks.push({
        id: womenRows[index].productId,
        extra: { audience: 'Women' }
      })
    }

    if (menRows[index]) {
      productPicks.push({
        id: menRows[index].productId,
        extra: { audience: 'Men' }
      })
    }
  }

  return productPicks
}

/**
 * Reloads men rows excluding women's product ids when the two lists overlap.
 */
const resolveMenRowsWithoutWomenOverlap = async (
  menRows,
  womenRows,
  menCategoryIds
) => {
  const womenProductIds = new Set(
    womenRows.map(row => String(row.productId))
  )
  const hasOverlapWithWomen = menRows.some(row =>
    womenProductIds.has(String(row.productId))
  )

  if (!hasOverlapWithWomen) {
    return menRows
  }

  const excludeProductIds = womenRows.map(row => row.productId)
  return findNewestProductPerSeller(menCategoryIds, excludeProductIds)
}

// Alternating women and men newest-per-store products for the home row.
export const getFeaturedProducts = async () => {
  const categories = await Category.find().select('path').lean()
  const womenCategoryIds = collectCategoryTreeIds(categories, 'women')
  const menCategoryIds = collectCategoryTreeIds(categories, 'men')

  const [womenRows, initialMenRows] = await Promise.all([
    findNewestProductPerSeller(womenCategoryIds),
    findNewestProductPerSeller(menCategoryIds)
  ])

  const menRows = await resolveMenRowsWithoutWomenOverlap(
    initialMenRows,
    womenRows,
    menCategoryIds
  )

  const productPicks = buildAlternatingAudiencePicks(womenRows, menRows)
  return fetchProductCardsInOrder(productPicks)
}

/**
 * Scores one active product for best-seller ranking (same rules as before).
 * Skips products without seller or http(s) photo.
 */
const buildBestSellerRankRow = (product, soldByProductId, ratingByProductId) => {
  const firstImage = product.images && product.images[0]
  const hasPhoto = firstImage && /^https?:/.test(firstImage.url)

  if (!product.seller || !hasPhoto) {
    return null
  }

  const soldRow = soldByProductId.get(String(product._id))
  const ratingRow = ratingByProductId.get(String(product._id))

  let unitsSold = 0
  let reviewCount = 0
  let ratingScore = 0

  if (soldRow) {
    unitsSold = soldRow.units
  }

  if (ratingRow) {
    reviewCount = ratingRow.count
  }

  if (reviewCount >= MIN_REVIEWS_TO_RANK) {
    ratingScore = Math.round(ratingRow.average * 10) / 10
  }

  return {
    id: product._id,
    seller: String(product.seller),
    units: unitsSold,
    reviewCount,
    score: ratingScore
  }
}

/** Sort: higher score, then units, then review count. */
const compareBestSellerRankRows = (left, right) => {
  return (
    right.score - left.score ||
    right.units - left.units ||
    right.reviewCount - left.reviewCount
  )
}

/**
 * Picks at most one product per seller, up to limit, from ranked rows.
 */
const pickBestSellerProductPicks = (rankedProducts, limit) => {
  const usedSellerIds = new Set()
  const productPicks = []

  for (const ranked of rankedProducts) {
    if (usedSellerIds.has(ranked.seller)) {
      continue
    }

    usedSellerIds.add(ranked.seller)
    productPicks.push({ id: ranked.id, extra: { unitsSold: ranked.units } })

    if (productPicks.length === limit) {
      break
    }
  }

  return productPicks
}

// Best product per store by rating, units sold, and review count.
export const getBestSellers = async ({ limit = 10 } = {}) => {
  const [activeProducts, soldRows, ratingRows] = await Promise.all([
    Product.find({ status: 'active' }).select('_id seller images').lean(),
    Order.aggregate([
      { $match: { orderStatus: { $nin: ['cancelled', 'returned'] } } },
      { $unwind: '$items' },
      { $match: { 'items.sellerStatus': { $ne: 'cancelled' } } },
      { $group: { _id: '$items.product', units: { $sum: '$items.quantity' } } }
    ]),
    ProductReview.aggregate([{ $match: VISIBLE_REVIEW_FILTER }, RATING_GROUP])
  ])

  const soldByProductId = indexDocumentsById(soldRows)
  const ratingByProductId = indexDocumentsById(ratingRows)
  const rankedProducts = []

  for (const product of activeProducts) {
    const rankRow = buildBestSellerRankRow(
      product,
      soldByProductId,
      ratingByProductId
    )

    if (rankRow) {
      rankedProducts.push(rankRow)
    }
  }

  rankedProducts.sort(compareBestSellerRankRows)

  const productPicks = pickBestSellerProductPicks(rankedProducts, limit)
  return fetchProductCardsInOrder(productPicks)
}

// Expands category ids to include all active descendant categories by path.
const expandCategoryIdsWithDescendants = async categoryIds => {
  const rows = await getActiveCategoryRows()
  const selectedIds = new Set(categoryIds.map(id => String(id)))
  const selectedCategories = rows.filter(category => selectedIds.has(String(category._id)))
  const allCategoryIds = [...categoryIds]

  for (const category of selectedCategories) {
    if (!category.path) continue

    const prefix = `${category.path}/`

    for (const row of rows) {
      if (row.status === 'active' && row.path?.startsWith(prefix)) {
        allCategoryIds.push(row._id)
      }
    }
  }

  return buildMongoInFilter(allCategoryIds)
}

// Resolves a category slug, path, or name into a Mongo filter including subcategories.
const resolveCategoryFilter = async categoryQuery => {
  const path = categoryQuery.toLowerCase()
  const slug = lastSlugFromPath(path)
  const rows = await getActiveCategoryRows()

  const activeRows = rows.filter(category => category.status === 'active')

  let matches = activeRows.filter(category => category.path === path)

  if (!matches.length) {
    matches = activeRows.filter(category => category.slug === slug)
  }

  if (!matches.length) {
    matches = activeRows.filter(category => category.name === categoryQuery)
  }

  const matchIds = []

  for (const match of matches) {
    matchIds.push(match._id)
  }

  return expandCategoryIdsWithDescendants(matchIds)
}

// Resolves comma-separated store names or slugs to a seller $in filter.
const resolveSellerFilter = async sellerQuery => {
  const orConditions = []

  for (const part of sellerQuery.split(',')) {
    const value = part.trim()

    if (value) {
      orConditions.push({ storeName: new RegExp(`^${escapeRegex(value)}$`, 'i') })
      orConditions.push({ storeSlug: value.toLowerCase() })
    }
  }

  const sellers = await Seller.find({ $or: orConditions }).select('_id').lean()
  const sellerIds = []

  for (const seller of sellers) {
    sellerIds.push(seller._id)
  }

  return buildMongoInFilter(sellerIds)
}

// Builds the MongoDB filter for the public product list from query options.
const buildProductListFilter = async options => {
  const { category, categories, search, seller, minPrice, maxPrice, inStock } = options
  const filter = { status: 'active' }

  if (categories.length) {
    const categoryObjectIds = []

    for (const categoryId of categories) {
      categoryObjectIds.push(new mongoose.Types.ObjectId(categoryId))
    }

    filter.categories = await expandCategoryIdsWithDescendants(categoryObjectIds)
  }

  if (category) {
    filter.categories = await resolveCategoryFilter(category)
  }

  if (seller) {
    filter.seller = await resolveSellerFilter(seller)
  }

  if (minPrice != null || maxPrice != null) {
    const priceRange = {}

    if (minPrice != null) {
      priceRange.$gte = Math.round(minPrice * 100)
    }

    if (maxPrice != null) {
      priceRange.$lte = Math.round(maxPrice * 100)
    }

    filter.pricePaise = mongoose.trusted(priceRange)
  }

  const andConditions = []

  if (inStock === 'true') {
    andConditions.push({ $nor: [OUT_OF_STOCK] })
  }

  if (inStock === 'false') {
    andConditions.push(OUT_OF_STOCK)
  }

  if (search) {
    for (const word of search.split(/\s+/)) {
      const pattern = new RegExp(escapeRegex(word), 'i')
      andConditions.push({ $or: [{ title: pattern }, { description: pattern }] })
    }
  }

  if (andConditions.length) {
    filter.$and = andConditions
  }

  return filter
}

// Returns one page of products sorted by weighted rating score.
const fetchProductsSortedByRating = async (filter, page, limit) => {
  const [matchingProducts, ratingsByProductId] = await Promise.all([
    Product.find(filter).select('_id publishedAt').lean(),
    getAllRatingsMap()
  ])
  const scoredProducts = []

  for (const product of matchingProducts) {
    const summary = ratingsByProductId.get(String(product._id)) || {
      rating: 0,
      reviewCount: 0
    }

    scoredProducts.push({
      id: product._id,
      score: computeWeightedRatingScore(summary.rating, summary.reviewCount),
      date: new Date(product.publishedAt || 0)
    })
  }

  scoredProducts.sort((left, right) => right.score - left.score || right.date - left.date)

  const startIndex = (page - 1) * limit
  const pageSlice = scoredProducts.slice(startIndex, startIndex + limit)
  const pageProductIds = []

  for (const item of pageSlice) {
    pageProductIds.push(item.id)
  }

  const pageProducts = await Product.find({ _id: buildMongoInFilter(pageProductIds) })
    .select(LIST_FIELDS)
    .lean()
  const productsById = indexDocumentsById(pageProducts)
  const orderedProducts = []

  for (const productId of pageProductIds) {
    const product = productsById.get(String(productId))

    if (product) {
      orderedProducts.push(product)
    }
  }

  return { products: orderedProducts, total: scoredProducts.length }
}

// Returns one page of products sorted by price or published date.
const fetchProductsSortedByField = async (filter, page, limit, sortBy, order) => {
  const direction = order === 'asc' ? 1 : -1
  let sort = { publishedAt: direction, _id: -1 }

  if (sortBy === 'price') {
    sort = { pricePaise: direction, _id: -1 }
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .select(LIST_FIELDS)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter)
  ])

  return { products, total }
}

/**
 * Populates seller/categories, attaches card images + variants + ratings.
 * Same shape as the previous inline getAllProducts ending.
 */
const buildCatalogProductCards = async products => {
  const [, variantLists] = await Promise.all([
    Product.populate(products, [
      { path: 'seller', select: SELLER_FIELDS, options: { lean: true } },
      { path: 'categories', select: CATEGORY_FIELDS, options: { lean: true } }
    ]),
    attachVariants(
      products.map(product => ({ _id: product._id })),
      CARD_VARIANT_FIELDS
    )
  ])

  const cards = []

  for (let index = 0; index < products.length; index++) {
    const product = products[index]

    cards.push({
      ...product,
      images: pickProductCardImages(product.images),
      variants: variantLists[index].variants
    })
  }

  return attachRatingsToProducts(cards)
}

// Public shop listing with filters, sorting, variants, ratings, and pagination.
export const getAllProducts = async ({
  page = 1,
  limit = 10,
  category,
  categories = [],
  search,
  seller,
  minPrice,
  maxPrice,
  inStock,
  sortBy = 'publishedAt',
  order = 'desc'
}) => {
  // Step 1: build Mongo filter from query options
  const filter = await buildProductListFilter({
    category,
    categories,
    search,
    seller,
    minPrice,
    maxPrice,
    inStock
  })

  // Step 2: sort page of products (rating uses weighted score path)
  let result

  if (sortBy === 'rating') {
    result = await fetchProductsSortedByRating(filter, page, limit)
  } else {
    result = await fetchProductsSortedByField(filter, page, limit, sortBy, order)
  }

  // Step 3: attach seller/category, card images, variants, ratings
  const cards = await buildCatalogProductCards(result.products)

  return {
    products: cards,
    pagination: buildPagination(page, limit, result.total)
  }
}