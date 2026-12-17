import mongoose from 'mongoose'
import Cart from './cart.model.js'
import Product from '../product/product.model.js'
import Variant from '../variants/variant.model.js'
import { toBuyable } from '../variants/variant.service.js'
import { ApiError } from '../../utils/ApiError.js'

const PRODUCT_FIELDS =
  'title slug images status sku pricePaise compareAtPricePaise stockQuantity trackInventory'

const MONGOOSE_DUPLICATE_KEY_CODE = 11000

// Returns true when a price is a positive whole number of paise.
const isValidPrice = (pricePaise) => {
  return Number.isInteger(pricePaise) && pricePaise > 0
}

// Returns true when two variant ids represent the same cart line (including both empty).
const isSameVariant = (firstVariantId, secondVariantId) => {
  if (firstVariantId == null || secondVariantId == null) {
    return firstVariantId == secondVariantId
  }

  return firstVariantId.toString() === secondVariantId.toString()
}

// Builds buyable variant fields from a product that has no separate variants.
const makeVariantFromProductOnly = (product) => {
  return {
    _id: null,
    sku: product.sku,
    pricePaise: product.pricePaise,
    compareAtPricePaise: product.compareAtPricePaise,
    stockQuantity: product.stockQuantity,
    trackInventory: product.trackInventory
  }
}

// Throws when quantity is missing or outside the allowed cart range.
const assertValidQuantity = (quantity) => {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new ApiError(400, 'Quantity must be between 1 and 99')
  }
}

// Throws when quantity is invalid or exceeds tracked stock for the variant.
const validateStock = (variant, quantity) => {
  assertValidQuantity(quantity)

  if (variant.trackInventory && variant.stockQuantity < quantity) {
    throw new ApiError(409, 'Insufficient stock')
  }
}

// Loads the product and chosen variant and checks they can be purchased.
const loadPurchasableProductAndVariant = async (productId, variantId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw new ApiError(400, 'Invalid product or variant ID')
  }

  if (variantId != null && !mongoose.isValidObjectId(variantId)) {
    throw new ApiError(400, 'Invalid product or variant ID')
  }

  const product = await Product.findOne({
    _id: productId,
    status: 'active'
  }).select(PRODUCT_FIELDS)

  if (!product) {
    throw new ApiError(404, 'Product not found or unavailable')
  }

  const hasVariants = await Variant.exists({ productId: productId })

  if (!hasVariants) {
    if (variantId) {
      throw new ApiError(400, 'This product has no variants')
    }

    if (!isValidPrice(product.pricePaise)) {
      throw new ApiError(400, 'This product has no purchasable options')
    }

    return { product, variant: makeVariantFromProductOnly(product) }
  }

  if (!variantId) {
    throw new ApiError(400, 'Variant ID is required for products with variants')
  }

  const variantFromDatabase = await Variant.findOne({
    _id: variantId,
    productId: productId
  })

  if (!variantFromDatabase) {
    throw new ApiError(404, 'Product variant not found')
  }

  const variant = toBuyable(variantFromDatabase)

  if (!isValidPrice(variant.pricePaise)) {
    throw new ApiError(400, 'Product has an invalid price')
  }

  return { product, variant }
}

// Finds or creates the single cart document for a user.
const getOrCreateCart = async (userId) => {
  try {
    const cart = await Cart.findOneAndUpdate(
      { user: userId },
      { $setOnInsert: { user: userId, items: [] } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return cart
  } catch (error) {
    if (error.code === MONGOOSE_DUPLICATE_KEY_CODE) {
      const cart = await Cart.findOne({ user: userId })

      if (cart) {
        return cart
      }
    }

    throw error
  }
}

// Loads a user's cart or throws when it does not exist.
const findCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId })

  if (!cart) {
    throw new ApiError(404, 'Cart not found')
  }

  return cart
}

// Finds one line item inside a cart document.
const findCartItem = (cart, itemId) => {
  const item = cart.items.id(itemId)

  if (!item) {
    throw new ApiError(404, 'Cart item not found')
  }

  return item
}

// Collects variant ids from cart items that reference a variant.
const collectVariantIdsFromItems = (cartItems) => {
  const variantIds = []

  for (const item of cartItems) {
    if (item.variant) {
      variantIds.push(item.variant)
    }
  }

  return variantIds
}

// Builds a map from variant id string to variant document.
const buildVariantLookupMap = (variants) => {
  const variantLookupById = new Map()

  for (const variant of variants) {
    variantLookupById.set(variant._id.toString(), variant)
  }

  return variantLookupById
}

// Builds one cart line for the client, or null when the product cannot be shown.
const buildCartLine = (item, variantLookupById) => {
  const product = item.product

  if (!product || product.status !== 'active') {
    return null
  }

  let variant = null

  if (item.variant == null) {
    variant = makeVariantFromProductOnly(product)
    variant.name = ''
  } else {
    const variantFromDatabase = variantLookupById.get(item.variant.toString())

    if (variantFromDatabase) {
      variant = toBuyable(variantFromDatabase)
    }
  }

  if (!variant || variant.pricePaise == null) {
    return null
  }

  let image = null

  if (product.images && product.images[0]) {
    image = product.images[0].url
  }

  const hasEnoughStock =
    !variant.trackInventory || variant.stockQuantity >= item.quantity

  return {
    itemId: item._id,
    productId: product._id,
    variantId: variant._id,
    title: product.title,
    slug: product.slug,
    image: image,
    name: variant.name,
    sku: variant.sku,
    pricePaise: variant.pricePaise,
    quantity: item.quantity,
    lineTotalPaise: variant.pricePaise * item.quantity,
    trackInventory: variant.trackInventory,
    stockQuantity: variant.stockQuantity,
    available: hasEnoughStock
  }
}

// Returns the user's cart with fresh product details, prices, and totals.
export const getCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId })
    .populate({ path: 'items.product', select: PRODUCT_FIELDS })
    .lean()

  if (!cart) {
    return { items: [], subtotalPaise: 0, totalItems: 0 }
  }

  const variantIds = collectVariantIdsFromItems(cart.items)

  const variants = await Variant.find({
    _id: mongoose.trusted({ $in: variantIds })
  }).lean()

  const variantLookupById = buildVariantLookupMap(variants)

  const items = []
  let subtotalPaise = 0
  let totalItems = 0

  for (const item of cart.items) {
    const line = buildCartLine(item, variantLookupById)

    if (line) {
      items.push(line)
      subtotalPaise = subtotalPaise + line.lineTotalPaise
      totalItems = totalItems + line.quantity
    }
  }

  return { items, subtotalPaise, totalItems }
}

// Adds a product (and optional variant) to the user's cart.
export const addToCart = async ({ userId, productId, variantId, quantity }) => {
  assertValidQuantity(quantity)

  const { product, variant } = await loadPurchasableProductAndVariant(
    productId,
    variantId
  )
  const cart = await getOrCreateCart(userId)

  let existingItem = null

  for (const item of cart.items) {
    const isSameProduct = item.product.toString() === product._id.toString()
    const isMatchingVariant = isSameVariant(item.variant, variant._id)

    if (isSameProduct && isMatchingVariant) {
      existingItem = item
      break
    }
  }

  if (existingItem) {
    const newQuantity = existingItem.quantity + quantity

    validateStock(variant, newQuantity)
    existingItem.quantity = newQuantity
  } else {
    validateStock(variant, quantity)
    cart.items.push({
      product: product._id,
      variant: variant._id,
      quantity: quantity
    })
  }

  await cart.save()

  return getCart(userId)
}

// Updates the quantity of one cart line.
export const updateCartItem = async ({ userId, itemId, quantity }) => {
  const cart = await findCart(userId)
  const item = findCartItem(cart, itemId)

  const { variant } = await loadPurchasableProductAndVariant(
    item.product,
    item.variant
  )
  validateStock(variant, quantity)

  item.quantity = quantity
  await cart.save()

  return getCart(userId)
}

// Removes one line from the user's cart.
export const removeCartItem = async ({ userId, itemId }) => {
  if (!mongoose.isValidObjectId(itemId)) {
    throw new ApiError(400, 'Invalid cart item ID')
  }

  const cart = await findCart(userId)
  const item = findCartItem(cart, itemId)

  item.deleteOne()
  await cart.save()

  return getCart(userId)
}

// Removes every line from the user's cart.
export const clearCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId })

  if (!cart) {
    return { items: [], subtotalPaise: 0, totalItems: 0 }
  }

  cart.items = []
  await cart.save()

  return getCart(userId)
}