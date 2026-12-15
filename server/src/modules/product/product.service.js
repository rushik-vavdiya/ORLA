import mongoose from 'mongoose'
import Product from './product.model.js'
import Category from '../category/category.model.js'
import { checkActiveCategories } from '../category/category.service.js'
import {
  attachVariants,
  CARD_VARIANT_FIELDS
} from '../variants/variant.service.js'
import Seller from '../seller/seller.model.js'
import Order from '../order/order.model.js'
import ProductReview from '../product-reviews/product-review.model.js'
import SellerReview from '../seller-reviews/seller-review.model.js'
import { getSellerReviewSummary } from '../seller-reviews/seller-review.service.js'
import { ApiError } from '../../utils/ApiError.js'

const PRICE_RATE = 8500
const PRODUCT_STATUSES = ['draft', 'active', 'archived']
const SELLER_FIELDS = 'storeName storeSlug storeAddress.city'
const PRODUCT_PAGE_SELLER_FIELDS =
  'storeName storeSlug description sellerType storeAddress.city logo.url'
const CATEGORY_FIELDS = 'name slug'

const SELLER_PRODUCT_FIELDS = 'title slug status categories images sku pricePaise compareAtPricePaise stockQuantity trackInventory createdAt'

// Fields returned by the public product list
const LIST_FIELDS =
  'seller title slug description categories images sku pricePaise compareAtPricePaise stockQuantity trackInventory createdAt'

// Average star rating (one decimal) and review count for each product, as a
// map keyed by product id. Products without reviews are not in the map.
const getRatingsByProduct = async productIds => {
  if (!productIds.length) return new Map()

  const rows = await ProductReview.aggregate([
    { $match: { productId: inList(productIds) } },
    { $group: { _id: '$productId', average: { $avg: '$rating' }, count: { $sum: 1 } } }
  ])

  return new Map(
    rows.map(row => [String(row._id), { rating: Math.round(row.average * 10) / 10, reviewCount: row.count }])
  )
}

const withRatings = async products => {
  const ratings = await getRatingsByProduct(products.map(product => product._id))

  return products.map(product => ({
    ...product,
    rating: ratings.get(String(product._id))?.rating ?? 0,
    reviewCount: ratings.get(String(product._id))?.reviewCount ?? 0
  }))
}

// A rating score that pulls products with few reviews toward the middle, so one
// 5-star review does not beat many good reviews. Unreviewed products score 0.
const PRIOR_REVIEWS = 4
const PRIOR_RATING = 3.5
const ratingScore = (average, count) =>
  count ? (average * count + PRIOR_RATING * PRIOR_REVIEWS) / (count + PRIOR_REVIEWS) : 0

// A card shows two photos: the first one, and on hover the last one of the same
// colour (catalogue file names are "<product>-<colour>-image-NN")
const cardImages = (images = []) => {
  const [first] = images
  if (!first) return []

  const prefix = first.url.includes('-image-')
    ? `${first.url.split('-image-')[0]}-image-`
    : ''
  const last = images.filter(image => image.url.startsWith(prefix)).at(-1)

  return last && last.url !== first.url ? [first, last] : [first]
}

// A product is out of stock when its stock is tracked and nothing is left
const OUT_OF_STOCK = { trackInventory: true, stockQuantity: 0 }

// Mongoose removes query operators ($in, $gte ...) unless they are marked as
// trusted. We only use it for operators we build ourselves.
const inList = values => mongoose.trusted({ $in: values })

// Escapes special characters so the text is matched literally
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const buildPagination = (page, limit, totalProducts) => ({
  page,
  limit,
  totalProducts,
  totalPages: Math.ceil(totalProducts / limit),
  hasNextPage: page * limit < totalProducts,
  hasPrevPage: page > 1
})


// CREATE PRODUCT
export const createProduct = async ({ sellerId, productData }) => {
  await checkActiveCategories(productData.categories)

  const product = await Product.create({
    ...productData,
    seller: sellerId,
    status: 'draft'
  })

  return product
}

export const getSellerProducts = async ({ sellerId, page = 1, limit = 10 }) => {
  const filter = { seller: sellerId }

  const [products, totalProducts] = await Promise.all([
    Product.find(filter)
      .select(SELLER_PRODUCT_FIELDS)
      .populate('categories', CATEGORY_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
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

  const [productWithVariants] = await attachVariants([product])

  return productWithVariants
}

export const getPublicProductBySlug = async slug => {
  const product = await Product.findOne({ slug, status: 'active' })
    .populate('seller', PRODUCT_PAGE_SELLER_FIELDS)
    .populate('categories', CATEGORY_FIELDS)
    .lean()

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  if (product.seller) {
    const [[sellerStats], productCount, reviewSummary] = await Promise.all([
      Seller.aggregate([
        { $match: { _id: product.seller._id } },
        {
          $project: {
            followerCount: { $size: { $ifNull: ['$followers', []] } }
          }
        }
      ]),
      Product.countDocuments({
        seller: product.seller._id,
        status: 'active'
      }),
      getSellerReviewSummary(product.seller._id)
    ])

    product.seller.followerCount = sellerStats?.followerCount ?? 0
    product.seller.productCount = productCount
    product.seller.averageRating = reviewSummary.averageRating
    product.seller.reviewCount = reviewSummary.reviewCount
  }

  const [productWithVariants] = await attachVariants([product])

  return productWithVariants
}

export const updateProduct = async ({ productId, sellerId, updateData }) => {
  if (updateData.categories) {
    await checkActiveCategories(updateData.categories)
  }

  const product = await Product.findOne({ _id: productId, seller: sellerId })

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  Object.assign(product, updateData)
  await product.save()

  return product
}

// Changes the status of a seller's product to 'draft', 'active' or 'archived'
export const changeProductStatus = async ({ productId, sellerId, status }) => {
  if (!PRODUCT_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${PRODUCT_STATUSES.join(', ')}`)
  }

  const product = await Product.findOne({ _id: productId, seller: sellerId })

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  if (product.status === status) {
    throw new ApiError(400, `Product is already ${status}`)
  }

  // A product can only go live with an image and active categories
  if (status === 'active') {
    if (product.images.length === 0) {
      throw new ApiError(400, 'At least one product image is required')
    }

    await checkActiveCategories(
      product.categories,
      'Product contains inactive categories'
    )

    product.publishedAt = new Date()
  }

  product.status = status
  await product.save({ validateModifiedOnly: true })

  return product
}

// Sellers that have at least one active product (for the filter list)
export const getProductSellers = async () => {
  const sellerIds = await Product.distinct('seller', { status: 'active' })

  return Seller.aggregate([
    {
      $match: {
        _id: inList(sellerIds),
        approvalStatus: 'approved'
      }
    },
    {
      $lookup: {
        from: SellerReview.collection.name,
        localField: '_id',
        foreignField: 'sellerId',
        pipeline: [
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
        followerCount: { $size: { $ifNull: ['$followers', []] } },
        averageRating: {
          $round: [
            { $ifNull: [{ $arrayElemAt: ['$reviewSummary.averageRating', 0] }, 0] },
            1
          ]
        },
        reviewCount: {
          $ifNull: [{ $arrayElemAt: ['$reviewSummary.reviewCount', 0] }, 0]
        }
      }
    },
    { $sort: { storeName: 1, _id: 1 } }
  ])
}

export const getFeaturedSellerGroups = async () =>
  Product.aggregate([
    { $match: { status: 'active', seller: { $ne: null } } },
    { $group: { _id: '$seller' } },
    {
      $lookup: {
        from: Product.collection.name,
        localField: '_id',
        foreignField: 'seller',
        pipeline: [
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
        ],
        as: 'products'
      }
    },
    {
      $lookup: {
        from: Seller.collection.name,
        localField: '_id',
        foreignField: '_id',
        pipeline: [
          { $match: { approvalStatus: 'approved' } },
          {
            $project: {
              storeName: 1,
              storeSlug: 1,
              'storeAddress.city': 1,
              followerCount: { $size: { $ifNull: ['$followers', []] } }
            }
          }
        ],
        as: 'seller'
      }
    },
    { $unwind: '$seller' },
    { $sort: { 'seller.storeName': 1 } },
    { $project: { _id: 0, seller: 1, products: 1 } }
  ])

export const getFeaturedOffers = async () =>
  Product.aggregate([
    {
      $match: {
        status: 'active',
        pricePaise: { $gt: 0 },
        compareAtPricePaise: { $type: 'number' }
      }
    },
    {
      $match: {
        $expr: { $gt: ['$compareAtPricePaise', '$pricePaise'] }
      }
    },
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

// Ids of a top-level category (by slug) and every category below it.
// All categories are read once, so the tree needs no query per level.
const findCategoryTreeIds = (categories, slug) => {
  const root = categories.find(category => category.slug === slug && !category.parent)
  if (!root) return []

  const ids = [root._id]
  for (let i = 0; i < ids.length; i++) {
    const parentId = String(ids[i])
    ids.push(
      ...categories
        .filter(category => String(category.parent) === parentId)
        .map(category => category._id)
    )
  }
  return ids
}

// Newest active product of every seller inside the given categories
const findNewestPerSeller = async (categoryIds, excludeIds = []) => {
  if (!categoryIds.length) return []

  return Product.aggregate([
    {
      $match: {
        status: 'active',
        categories: { $in: categoryIds },
        _id: { $nin: excludeIds }
      }
    },
    { $sort: { createdAt: -1, _id: -1 } },
    { $group: { _id: '$seller', productId: { $first: '$_id' }, createdAt: { $first: '$createdAt' } } },
    { $sort: { createdAt: -1, productId: -1 } }
  ])
}

// "The ORLA edit": the newest women's and the newest men's product of every
// seller, alternating women / men so both show from the first rows
export const getFeaturedProducts = async () => {
  const categories = await Category.find().select('slug parent').lean()
  const womenIds = findCategoryTreeIds(categories, 'women')
  const menIds = findCategoryTreeIds(categories, 'men')

  let [women, men] = await Promise.all([
    findNewestPerSeller(womenIds),
    findNewestPerSeller(menIds)
  ])

  // A product in both trees is shown only once, under women. Only then is the
  // men's list read again without the products already picked.
  const womenPicks = new Set(women.map(item => String(item.productId)))
  if (men.some(item => womenPicks.has(String(item.productId)))) {
    men = await findNewestPerSeller(menIds, women.map(item => item.productId))
  }

  const picks = []
  for (let i = 0; i < Math.max(women.length, men.length); i++) {
    if (women[i]) picks.push({ id: women[i].productId, audience: 'Women' })
    if (men[i]) picks.push({ id: men[i].productId, audience: 'Men' })
  }

  const [products, variantLists] = await Promise.all([
    Product.find({ _id: inList(picks.map(pick => pick.id)) })
      .select(LIST_FIELDS)
      .populate('seller', SELLER_FIELDS)
      .populate('categories', CATEGORY_FIELDS)
      .lean(),
    attachVariants(
      picks.map(pick => ({ _id: pick.id })),
      CARD_VARIANT_FIELDS
    )
  ])

  const variantsById = new Map(
    variantLists.map(item => [String(item._id), item.variants])
  )
  const byId = new Map(products.map(product => [String(product._id), product]))
  const ordered = picks
    .map(pick => {
      const product = byId.get(String(pick.id))
      return (
        product && {
          ...product,
          images: cardImages(product.images),
          audience: pick.audience,
          variants: variantsById.get(String(pick.id))
        }
      )
    })
    .filter(Boolean)

  return withRatings(ordered)
}

// "Best sellers": one product per seller. A product ranks by its review rating
// first (best rated on top, from 5 reviews up), then by units ordered (not counting cancelled or
// returned orders), then by number of reviews. A product without a real photo
// is left out. Every seller shows only its own best product.
const MIN_REVIEWS_TO_RANK = 5

export const getBestSellers = async ({ limit = 10 } = {}) => {
  const [active, sold, rated] = await Promise.all([
    Product.find({ status: 'active' }).select('_id seller images').lean(),
    Order.aggregate([
      { $match: { orderStatus: { $nin: ['cancelled', 'returned'] } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', units: { $sum: '$items.quantity' } } }
    ]),
    ProductReview.aggregate([
      { $group: { _id: '$productId', average: { $avg: '$rating' }, count: { $sum: 1 } } }
    ])
  ])

  const units = new Map(sold.map(row => [String(row._id), row.units]))
  const reviews = new Map(rated.map(row => [String(row._id), row]))

  const ranked = active.filter(product => product.seller && /^https?:/.test(product.images?.[0]?.url || '')).map(product => ({
    id: product._id,
    seller: String(product.seller),
    units: units.get(String(product._id)) ?? 0,
    reviewCount: reviews.get(String(product._id))?.count ?? 0,
    // The average to one decimal, as shown on the card. Under 5 reviews is too
    // little to rank on, so those products come after the well-reviewed ones.
    score:
      (reviews.get(String(product._id))?.count ?? 0) >= MIN_REVIEWS_TO_RANK
        ? Math.round(reviews.get(String(product._id)).average * 10) / 10
        : 0
  }))
  ranked.sort((a, b) => b.score - a.score || b.units - a.units || b.reviewCount - a.reviewCount)

  // The list is sorted best first, so the first product seen for a seller is its best
  const seen = new Set()
  const picks = []
  for (const item of ranked) {
    if (seen.has(item.seller)) continue
    seen.add(item.seller)
    picks.push(item)
    if (picks.length === limit) break
  }

  const [products, variantLists] = await Promise.all([
    Product.find({ _id: inList(picks.map(pick => pick.id)) })
      .select(LIST_FIELDS)
      .populate('seller', SELLER_FIELDS)
      .populate('categories', CATEGORY_FIELDS)
      .lean(),
    attachVariants(picks.map(pick => ({ _id: pick.id })), CARD_VARIANT_FIELDS)
  ])

  const byId = new Map(products.map(product => [String(product._id), product]))
  const variantsById = new Map(variantLists.map(item => [String(item._id), item.variants]))

  const ordered = picks
    .map(pick => {
      const product = byId.get(String(pick.id))
      return (
        product && {
          ...product,
          images: cardImages(product.images),
          variants: variantsById.get(String(pick.id)),
          unitsSold: pick.units
        }
      )
    })
    .filter(Boolean)

  return withRatings(ordered)
}

// ---------- Product list filters ----------

// Finds the category by name or slug. Returns a filter value for `categories`.
const findCategoryFilter = async category => {
  const records = await Category.find({
    status: 'active',
    $or: [{ name: category }, { slug: category.toLowerCase() }]
  })
    .select('_id slug')
    .lean()

  // A slug names one category; a name such as "Footwear" may match several
  const bySlug = records.filter(record => record.slug === category.toLowerCase())

  return withSubcategories((bySlug.length ? bySlug : records).map(record => record._id))
}

// A filter matching these categories and every active category below them, so
// "Footwear" also finds the products filed under Heels or Sneakers
const withSubcategories = async categoryIds => {
  const found = new Map(categoryIds.map(id => [String(id), id]))
  let level = categoryIds

  while (level.length) {
    const children = await Category.find({ status: 'active', parent: inList(level) })
      .select('_id')
      .lean()

    level = children.map(child => child._id).filter(id => !found.has(String(id)))
    level.forEach(id => found.set(String(id), id))
  }

  return inList([...found.values()])
}

// `seller` can hold several stores separated by commas (names or slugs).
// Returns a filter value for `seller`.
const findSellerFilter = async seller => {
  const values = seller.split(',').map(value => value.trim()).filter(Boolean)

  const sellers = await Seller.find({
    $or: values.flatMap(value => [
      { storeName: new RegExp(`^${escapeRegex(value)}$`, 'i') },
      { storeSlug: value.toLowerCase() }
    ])
  })
    .select('_id')
    .lean()

  return inList(sellers.map(record => record._id))
}

// Products sorted by rating. The score pulls products with few reviews toward
// the middle, so one 5-star review does not beat many good reviews.
const findTopRated = async ({ filter, page, limit }) => {
  const matching = await Product.find(filter).select('_id publishedAt').lean()
  const ratings = await getRatingsByProduct(matching.map(product => product._id))

  const scored = matching
    .map(product => {
      const { rating = 0, reviewCount = 0 } = ratings.get(String(product._id)) || {}

      return { id: product._id, score: ratingScore(rating, reviewCount), publishedAt: product.publishedAt }
    })
    .sort((a, b) => b.score - a.score || new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))

  const pageIds = scored.slice((page - 1) * limit, page * limit).map(item => item.id)
  const found = await Product.find({ _id: inList(pageIds) }).select(LIST_FIELDS).lean()
  const byId = new Map(found.map(product => [String(product._id), product]))

  return [pageIds.map(id => byId.get(String(id))).filter(Boolean), scored.length]
}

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
  const filter = { status: 'active' }
  const andFilters = []

  if (categories.length) {
    filter.categories = await withSubcategories(
      categories.map(categoryId => new mongoose.Types.ObjectId(categoryId))
    )
  }

  // A category name or slug replaces the category id list
  if (category) {
    filter.categories = await findCategoryFilter(category)
  }

  if (seller) {
    filter.seller = await findSellerFilter(seller)
  }

  if (minPrice != null || maxPrice != null) {
    const priceFilter = {}
    if (minPrice != null) priceFilter.$gte = Math.round(minPrice * PRICE_RATE)
    if (maxPrice != null) priceFilter.$lte = Math.round(maxPrice * PRICE_RATE)

    filter.pricePaise = mongoose.trusted(priceFilter)
  }

  if (inStock === 'true') andFilters.push({ $nor: [OUT_OF_STOCK] })
  if (inStock === 'false') andFilters.push(OUT_OF_STOCK)

  // Every word of the search must appear in the title or the description
  if (search) {
    for (const word of search.split(/\s+/)) {
      const pattern = new RegExp(escapeRegex(word), 'i')
      andFilters.push({ $or: [{ title: pattern }, { description: pattern }] })
    }
  }

  if (andFilters.length) {
    filter.$and = andFilters
  }

  const direction = order === 'asc' ? 1 : -1
  const sort =
    sortBy === 'price'
      ? { pricePaise: direction, _id: -1 }
      : { publishedAt: direction, _id: -1 }

  const [products, totalProducts] =
    sortBy === 'rating'
      ? await findTopRated({ filter, page, limit })
      : await Promise.all([
          Product.find(filter)
            .select(LIST_FIELDS)
            .sort(sort)
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
          Product.countDocuments(filter)
        ])

  // Seller, categories and variants do not depend on each other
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

  return {
    products: await withRatings(
      products.map((product, index) => ({
        ...product,
        images: cardImages(product.images),
        variants: variantLists[index].variants
      }))
    ),
    pagination: buildPagination(page, limit, totalProducts)
  }
}
