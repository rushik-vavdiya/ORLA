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

// ---------- Settings ----------

const PRODUCT_STATUSES = ['draft', 'active', 'archived']
const SELLER_FIELDS = 'storeName storeSlug storeAddress.city'
const PRODUCT_PAGE_SELLER_FIELDS =
  'storeName storeSlug description sellerType storeAddress.city logo.url'
const CATEGORY_FIELDS = 'name slug'
const SELLER_PRODUCT_FIELDS =
  'title slug status categories images sku pricePaise compareAtPricePaise stockQuantity trackInventory createdAt'

// Fields of the public product list
const LIST_FIELDS =
  'seller title slug description categories images sku pricePaise compareAtPricePaise stockQuantity trackInventory createdAt'

// Counts the followers of a store (0 when there is no list)
const FOLLOWER_COUNT = { $size: { $ifNull: ['$followers', []] } }

// Average stars and number of reviews of each product
const RATING_GROUP = {
  $group: { _id: '$productId', average: { $avg: '$rating' }, count: { $sum: 1 } }
}
const VISIBLE_REVIEW_FILTER = { isHidden: mongoose.trusted({ $ne: true }) }

// Out of stock = stock is tracked and nothing is left
const OUT_OF_STOCK = { trackInventory: true, stockQuantity: 0 }

// Used for the rating score
const PRIOR_REVIEWS = 4
const PRIOR_RATING = 3.5

// A product needs this many reviews before its stars count for "best sellers"
const MIN_REVIEWS_TO_RANK = 5

// ---------- Small helpers ----------

// "value is one of these". mongoose.trusted allows our own $ operators.
const inList = values => {
  return mongoose.trusted({ $in: values })
}

// Makes characters like . * ? normal text, so a search matches them as typed
const escapeRegex = value => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// A Map to find an item quickly by its _id
const mapById = items => {
  const map = new Map()

  for (const item of items) {
    map.set(String(item._id), item)
  }

  return map
}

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

const findSellerProduct = async (productId, sellerId) => {
  const product = await Product.findOne({ _id: productId, seller: sellerId })

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  return product
}

// ---------- Ratings and images ----------

// Returns a Map: product id -> { rating, reviewCount }
const getRatingsByProduct = async productIds => {
  const ratings = new Map()

  if (!productIds.length) {
    return ratings
  }

  const rows = await ProductReview.aggregate([
    { $match: { productId: inList(productIds) } },
    { $match: VISIBLE_REVIEW_FILTER },
    RATING_GROUP
  ])

  for (const row of rows) {
    ratings.set(String(row._id), {
      rating: Math.round(row.average * 10) / 10, // one decimal, like 4.3
      reviewCount: row.count
    })
  }

  return ratings
}

// Adds rating and reviewCount to every product
const withRatings = async products => {
  const ids = products.map(product => product._id)
  const ratings = await getRatingsByProduct(ids)

  return products.map(product => {
    const found = ratings.get(String(product._id)) || { rating: 0, reviewCount: 0 }

    return { ...product, rating: found.rating, reviewCount: found.reviewCount }
  })
}

// A product with few reviews is pulled toward the middle, so one 5-star
// review does not beat many good reviews. No reviews = 0.
const ratingScore = (average, count) => {
  if (!count) {
    return 0
  }

  return (average * count + PRIOR_RATING * PRIOR_REVIEWS) / (count + PRIOR_REVIEWS)
}

// A product card shows 2 photos: the first one, and (on hover) the last one of
// the same colour. File names look like "<product>-<colour>-image-NN".
const cardImages = (images = []) => {
  const first = images[0]

  if (!first) {
    return []
  }

  let prefix = ''

  if (first.url.includes('-image-')) {
    prefix = `${first.url.split('-image-')[0]}-image-`
  }

  const sameColour = images.filter(image => image.url.startsWith(prefix))
  const last = sameColour[sameColour.length - 1]

  if (last && last.url !== first.url) {
    return [first, last]
  }

  return [first]
}

// ---------- Seller: create, read, update ----------

export const createProduct = async ({ sellerId, productData }) => {
  await checkActiveCategories(productData.categories)

  const product = await Product.create({
    ...productData,
    seller: sellerId,
    status: 'draft'
  })

  return product
}

export const getSellerProducts = async ({ sellerId, page = 1, limit = 10, search }) => {
  const filter = { seller: sellerId }

  if (search) {
    filter.title = new RegExp(escapeRegex(search), 'i')
  }

  const [products, totalProducts] = await Promise.all([
    Product.find(filter)
      .select(SELLER_PRODUCT_FIELDS)
      .populate('categories', CATEGORY_FIELDS)
      .sort({ createdAt: -1, _id: -1 }) // newest first
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter)
  ])

  return {
    products: await attachVariants(products),
    pagination: buildPagination(page, limit, totalProducts)
  }
}

export const getSellerProductById = async ({ productId, sellerId }) => {
  const product = await Product.findOne({ _id: productId, seller: sellerId })
    .populate('categories', CATEGORY_FIELDS)
    .lean()

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  const list = await attachVariants([product])

  return list[0]
}

// Adds followers, product count and rating to the seller of a product
const addSellerStats = async seller => {
  const [rows, productCount, reviewSummary] = await Promise.all([
    Seller.aggregate([
      { $match: { _id: seller._id } },
      { $project: { followerCount: FOLLOWER_COUNT } }
    ]),
    Product.countDocuments({ seller: seller._id, status: 'active' }),
    getSellerReviewSummary(seller._id)
  ])

  seller.followerCount = 0

  if (rows[0]) {
    seller.followerCount = rows[0].followerCount
  }

  seller.productCount = productCount
  seller.averageRating = reviewSummary.averageRating
  seller.reviewCount = reviewSummary.reviewCount
}

// The product page
export const getPublicProductBySlug = async slug => {
  const product = await Product.findOne({ slug: slug, status: 'active' })
    .populate('seller', PRODUCT_PAGE_SELLER_FIELDS)
    .populate('categories', CATEGORY_FIELDS)
    .lean()

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  if (product.seller) {
    await addSellerStats(product.seller)
  }

  const list = await attachVariants([product])

  return list[0]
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

  // Copy the new values onto the product
  Object.assign(product, updateData)
  await product.save()

  return product
}

// status is 'draft', 'active' or 'archived'
export const changeProductStatus = async ({ productId, sellerId, status }) => {
  if (!PRODUCT_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${PRODUCT_STATUSES.join(', ')}`)
  }

  const product = await findSellerProduct(productId, sellerId)

  if (product.status === status) {
    throw new ApiError(400, `Product is already ${status}`)
  }

  // To go live, a product needs an image and active categories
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

// ---------- Stores and offers ----------

// Stores that have at least one active product (for the filter list)
export const getProductSellers = async () => {
  const sellerIds = await Product.distinct('seller', { status: 'active' })

  const sellers = await Seller.aggregate([
    { $match: { _id: inList(sellerIds), approvalStatus: 'approved' } },
    // Get the review numbers of each store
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
    // Choose the fields to return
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

// Every approved store with its 3 newest products
export const getFeaturedSellerGroups = async () => {
  // Used inside $lookup: the 3 newest active products of one store
  const newestProducts = [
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
        images: { $slice: ['$images', 1] } // only the first image
      }
    }
  ]

  // Used inside $lookup: the store details
  const storeDetails = [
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

  const groups = await Product.aggregate([
    { $match: { status: 'active', seller: { $ne: null } } },
    { $group: { _id: '$seller' } }, // one row for every store
    {
      $lookup: {
        from: Product.collection.name,
        localField: '_id',
        foreignField: 'seller',
        pipeline: newestProducts,
        as: 'products'
      }
    },
    {
      $lookup: {
        from: Seller.collection.name,
        localField: '_id',
        foreignField: '_id',
        pipeline: storeDetails,
        as: 'seller'
      }
    },
    { $unwind: '$seller' }, // removes stores that are not approved
    { $sort: { 'seller.storeName': 1 } },
    { $project: { _id: 0, seller: 1, products: 1 } }
  ])

  return groups
}

// The 4 products with an old (higher) price, biggest old price first
export const getFeaturedOffers = async () => {
  const offers = await Product.aggregate([
    {
      $match: {
        status: 'active',
        pricePaise: { $gt: 0 },
        compareAtPricePaise: { $type: 'number' }
      }
    },
    // $expr compares two fields of the same product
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

// ---------- Home page product rows ----------

// Loads the picked products (and their variants) and keeps the order of the picks.
// Each pick is { id, extra }. "extra" holds more fields to add to the product.
const loadProductCards = async picks => {
  const ids = picks.map(pick => pick.id)

  const [products, variantLists] = await Promise.all([
    Product.find({ _id: inList(ids) })
      .select(LIST_FIELDS)
      .populate('seller', SELLER_FIELDS)
      .populate('categories', CATEGORY_FIELDS)
      .lean(),
    attachVariants(
      ids.map(id => ({ _id: id })),
      CARD_VARIANT_FIELDS
    )
  ])

  const productsById = mapById(products)
  const variantsById = mapById(variantLists)
  const cards = []

  for (const pick of picks) {
    const product = productsById.get(String(pick.id))

    if (product) {
      cards.push({
        ...product,
        ...pick.extra,
        images: cardImages(product.images),
        variants: variantsById.get(String(pick.id)).variants
      })
    }
  }

  return withRatings(cards)
}

// Ids of a top category and all the categories below it, found by path
const findCategoryTreeIds = (categories, topPath) => {
  return categories
    .filter(category => category.path === topPath || category.path?.startsWith(`${topPath}/`))
    .map(category => category._id)
}

// The newest active product of every store in these categories
const findNewestPerSeller = async (categoryIds, excludeIds = []) => {
  if (!categoryIds.length) {
    return []
  }

  const rows = await Product.aggregate([
    {
      $match: {
        status: 'active',
        categories: { $in: categoryIds },
        _id: { $nin: excludeIds } // $nin = not in this list
      }
    },
    { $sort: { createdAt: -1, _id: -1 } },
    // keep the first (newest) product of each store
    { $group: { _id: '$seller', productId: { $first: '$_id' }, createdAt: { $first: '$createdAt' } } },
    { $sort: { createdAt: -1, productId: -1 } }
  ])

  return rows
}

// "The ORLA edit": the newest women's and men's product of every store,
// shown one after the other: women, men, women, men
export const getFeaturedProducts = async () => {
  const categories = await Category.find().select('path').lean()
  const womenIds = findCategoryTreeIds(categories, 'women')
  const menIds = findCategoryTreeIds(categories, 'men')

  let [women, men] = await Promise.all([
    findNewestPerSeller(womenIds),
    findNewestPerSeller(menIds)
  ])

  // A product in both lists is shown only under women
  const womenProductIds = new Set(women.map(item => String(item.productId)))
  const hasSameProduct = men.some(item => womenProductIds.has(String(item.productId)))

  if (hasSameProduct) {
    const excludeIds = women.map(item => item.productId)
    men = await findNewestPerSeller(menIds, excludeIds)
  }

  const picks = []
  const longest = Math.max(women.length, men.length)

  for (let i = 0; i < longest; i++) {
    if (women[i]) {
      picks.push({ id: women[i].productId, extra: { audience: 'Women' } })
    }

    if (men[i]) {
      picks.push({ id: men[i].productId, extra: { audience: 'Men' } })
    }
  }

  return loadProductCards(picks)
}

// "Best sellers": the best product of every store. Order: stars, then units
// sold, then number of reviews. Products without a real photo are left out.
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

  const soldById = mapById(soldRows)
  const ratingById = mapById(ratingRows)
  const ranked = []

  for (const product of activeProducts) {
    const firstImage = product.images && product.images[0]
    const hasPhoto = firstImage && /^https?:/.test(firstImage.url)

    if (!product.seller || !hasPhoto) {
      continue
    }

    const sold = soldById.get(String(product._id))
    const rating = ratingById.get(String(product._id))

    let units = 0
    let reviewCount = 0
    let score = 0

    if (sold) units = sold.units
    if (rating) reviewCount = rating.count

    // With too few reviews the stars do not count
    if (reviewCount >= MIN_REVIEWS_TO_RANK) {
      score = Math.round(rating.average * 10) / 10
    }

    ranked.push({ id: product._id, seller: String(product.seller), units, reviewCount, score })
  }

  // Best first
  ranked.sort((a, b) => b.score - a.score || b.units - a.units || b.reviewCount - a.reviewCount)

  // Keep only the first (best) product of each store
  const usedSellers = new Set()
  const picks = []

  for (const item of ranked) {
    if (usedSellers.has(item.seller)) {
      continue
    }

    usedSellers.add(item.seller)
    picks.push({ id: item.id, extra: { unitsSold: item.units } })

    if (picks.length === limit) {
      break
    }
  }

  return loadProductCards(picks)
}

// ---------- Product list filters ----------

// These categories and every active category below them, so "footwear"
// also finds heels and sneakers. A child's path starts with its parent's path.
const withSubcategories = async categoryIds => {
  const chosen = await Category.find({ _id: inList(categoryIds) }).select('path').lean()

  const inside = chosen
    .filter(category => category.path)
    .map(category => ({ path: new RegExp(`^${escapeRegex(category.path)}/`) }))

  const children = inside.length
    ? await Category.find({ status: 'active', $or: inside }).select('_id').lean()
    : []

  return inList([...categoryIds, ...children.map(category => category._id)])
}

// Finds a category by path ("men/jeans"), slug ("jeans") or name ("Jeans")
const findCategoryFilter = async category => {
  const path = category.toLowerCase()
  // The last part of the path. It still works after a parent was deleted.
  const slug = path.split('/').pop()

  const search = async where =>
    Category.find({ status: 'active', ...where }).select('_id').lean()

  let matches = await search({ path })

  if (!matches.length) matches = await search({ slug })
  if (!matches.length) matches = await search({ name: category })

  return withSubcategories(matches.map(record => record._id))
}

// seller can be many stores separated by commas (names or slugs)
const findSellerFilter = async seller => {
  const conditions = []

  for (const part of seller.split(',')) {
    const value = part.trim()

    if (value) {
      // ^ and $ = the whole name must match
      conditions.push({ storeName: new RegExp(`^${escapeRegex(value)}$`, 'i') })
      conditions.push({ storeSlug: value.toLowerCase() })
    }
  }

  const sellers = await Seller.find({ $or: conditions }).select('_id').lean()

  return inList(sellers.map(record => record._id))
}

// Builds the database filter from the search options
const buildProductFilter = async options => {
  const { category, categories, search, seller, minPrice, maxPrice, inStock } = options
  const filter = { status: 'active' }

  if (categories.length) {
    const ids = categories.map(id => new mongoose.Types.ObjectId(id))
    filter.categories = await withSubcategories(ids)
  }

  // A category name or slug replaces the list of ids
  if (category) {
    filter.categories = await findCategoryFilter(category)
  }

  if (seller) {
    filter.seller = await findSellerFilter(seller)
  }

  if (minPrice != null || maxPrice != null) {
    const price = {}
    // The shop's price filter sends rupees, the database is in paise

    if (minPrice != null) price.$gte = Math.round(minPrice * 100)
    if (maxPrice != null) price.$lte = Math.round(maxPrice * 100)

    filter.pricePaise = mongoose.trusted(price)
  }

  // Every condition in this list must be true
  const conditions = []

  if (inStock === 'true') conditions.push({ $nor: [OUT_OF_STOCK] }) // NOT out of stock
  if (inStock === 'false') conditions.push(OUT_OF_STOCK)

  // Every word of the search must be in the title or the description
  if (search) {
    for (const word of search.split(/\s+/)) {
      const pattern = new RegExp(escapeRegex(word), 'i')
      conditions.push({ $or: [{ title: pattern }, { description: pattern }] })
    }
  }

  if (conditions.length) {
    filter.$and = conditions
  }

  return filter
}

// One page of products, best rated first. Returns { products, total }.
const findTopRated = async (filter, page, limit) => {
  const matching = await Product.find(filter).select('_id publishedAt').lean()
  const ratings = await getRatingsByProduct(matching.map(product => product._id))

  const scored = matching.map(product => {
    const found = ratings.get(String(product._id)) || { rating: 0, reviewCount: 0 }

    return {
      id: product._id,
      score: ratingScore(found.rating, found.reviewCount),
      date: new Date(product.publishedAt || 0)
    }
  })

  // Highest score first. Same score: newest first.
  scored.sort((a, b) => b.score - a.score || b.date - a.date)

  const start = (page - 1) * limit
  const pageIds = scored.slice(start, start + limit).map(item => item.id)

  const found = await Product.find({ _id: inList(pageIds) }).select(LIST_FIELDS).lean()
  const productsById = mapById(found)

  // Put them back in the score order
  const products = pageIds.map(id => productsById.get(String(id))).filter(Boolean)

  return { products, total: scored.length }
}

// One page of products, sorted by price or date. Returns { products, total }.
const findSorted = async (filter, page, limit, sortBy, order) => {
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

// The shop page: search, filters, sorting and pages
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
  const filter = await buildProductFilter({
    category,
    categories,
    search,
    seller,
    minPrice,
    maxPrice,
    inStock
  })

  let result

  if (sortBy === 'rating') {
    result = await findTopRated(filter, page, limit)
  } else {
    result = await findSorted(filter, page, limit, sortBy, order)
  }

  const products = result.products

  // Add the seller, categories and variants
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

  const cards = products.map((product, index) => {
    return {
      ...product,
      images: cardImages(product.images),
      variants: variantLists[index].variants
    }
  })

  return {
    products: await withRatings(cards),
    pagination: buildPagination(page, limit, result.total)
  }
}
