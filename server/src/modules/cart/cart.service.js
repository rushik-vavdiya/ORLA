import mongoose from 'mongoose'
import Cart from './cart.model.js'
import Product from '../product/product.model.js'
import Variant from '../variants/variant.model.js'
import { toBuyable } from '../variants/variant.service.js'
import { ApiError } from '../../utils/ApiError.js'

const PRODUCT_FIELDS =
  'title slug images status sku pricePaise compareAtPricePaise stockQuantity trackInventory'

const emptyCart = () => ({ items: [], subtotalPaise: 0, totalItems: 0 })

const isValidPrice = price => Number.isInteger(price) && price > 0

// Two variant ids are the same when both are empty or both have the same value
const isSameVariant = (variantA, variantB) => {
  if (variantA == null || variantB == null) return variantA == variantB

  return variantA.toString() === variantB.toString()
}

// Uses the price and stock saved on the product itself (for products without variants)
const productToVariant = product => ({
  _id: null,
  sku: product.sku,
  pricePaise: product.pricePaise,
  compareAtPricePaise: product.compareAtPricePaise,
  stockQuantity: product.stockQuantity,
  trackInventory: product.trackInventory
})

// Finds a product and checks that the chosen variant can be bought
const getValidProductVariant = async (productId, variantId) => {
  const isBadProductId = !mongoose.isValidObjectId(productId)
  const isBadVariantId = variantId != null && !mongoose.isValidObjectId(variantId)

  if (isBadProductId || isBadVariantId) {
    throw new ApiError(400, 'Invalid product or variant ID')
  }

  const product = await Product.findOne({
    _id: productId,
    status: 'active'
  }).select(PRODUCT_FIELDS)

  if (!product) {
    throw new ApiError(404, 'Product not found or unavailable')
  }

  const hasVariants = await Variant.exists({ productId })

  // Product without variants: buy it as it is
  if (!hasVariants) {
    if (variantId) {
      throw new ApiError(400, 'This product has no variants')
    }

    if (!isValidPrice(product.pricePaise)) {
      throw new ApiError(400, 'This product has no purchasable options')
    }

    return { product, variant: productToVariant(product) }
  }

  if (!variantId) {
    throw new ApiError(400, 'Variant ID is required for products with variants')
  }

  const variantRecord = await Variant.findOne({ _id: variantId, productId })

  if (!variantRecord) {
    throw new ApiError(404, 'Product variant not found')
  }

  const variant = toBuyable(variantRecord)

  if (!isValidPrice(variant.pricePaise)) {
    throw new ApiError(400, 'Product has an invalid price')
  }

  return { product, variant }
}

// Checks the quantity, and the stock when inventory tracking is on
const validateStock = (variant, quantity) => {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new ApiError(400, 'Quantity must be between 1 and 99')
  }

  if (variant.trackInventory && variant.stockQuantity < quantity) {
    throw new ApiError(409, 'Insufficient stock')
  }
}

// Gets the user's cart, or creates it (one cart per user)
const getOrCreateCart = async userId => {
  try {
    return await Cart.findOneAndUpdate(
      { user: userId },
      { $setOnInsert: { user: userId, items: [] } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  } catch (error) {
    // Two first requests at the same time: the other one created the cart already
    if (error.code === 11000) {
      const cart = await Cart.findOne({ user: userId })

      if (cart) return cart
    }

    throw error
  }
}

// Finds a cart item or throws 404
const findCartItem = (cart, itemId) => {
  const item = cart.items.id(itemId)

  if (!item) {
    throw new ApiError(404, 'Cart item not found')
  }

  return item
}

// Turns one saved cart item into the object sent to the client (null if it cannot be shown)
// variantsById holds the variants of all cart items
const buildCartLine = (item, variantsById) => {
  const product = item.product

  if (!product || product.status !== 'active') return null

  let variant

  if (item.variant == null) {
    variant = { ...productToVariant(product), name: '' }
  } else {
    const variantRecord = variantsById.get(item.variant.toString())

    variant = variantRecord && toBuyable(variantRecord)
  }

  if (!variant || variant.pricePaise == null) return null

  return {
    itemId: item._id,
    productId: product._id,
    variantId: variant._id,
    title: product.title,
    slug: product.slug,
    image: product.images?.[0]?.url ?? null,
    name: variant.name,
    sku: variant.sku,
    pricePaise: variant.pricePaise,
    quantity: item.quantity,
    lineTotalPaise: variant.pricePaise * item.quantity,
    trackInventory: variant.trackInventory,
    stockQuantity: variant.stockQuantity,
    available: !variant.trackInventory || variant.stockQuantity >= item.quantity
  }
}

// GET CART WITH CURRENT PRODUCT DETAILS AND PRICES
export const getCart = async userId => {
  const cart = await Cart.findOne({ user: userId })
    .populate({ path: 'items.product', select: PRODUCT_FIELDS })
    .lean()

  if (!cart) return emptyCart()

  const variantIds = cart.items
    .map(item => item.variant)
    .filter(Boolean)

  const variants = await Variant.find({
    _id: mongoose.trusted({ $in: variantIds })
  }).lean()

  const variantsById = new Map(
    variants.map(variant => [variant._id.toString(), variant])
  )

  const items = []
  let subtotalPaise = 0
  let totalItems = 0

  for (const cartItem of cart.items) {
    const line = buildCartLine(cartItem, variantsById)

    if (!line) continue

    items.push(line)
    subtotalPaise += line.lineTotalPaise
    totalItems += line.quantity
  }

  return { items, subtotalPaise, totalItems }
}

// ADD ITEM TO CART
export const addToCart = async ({ userId, productId, variantId, quantity }) => {
  validateStock({ trackInventory: false }, quantity)

  const { product, variant } = await getValidProductVariant(
    productId,
    variantId
  )

  const cart = await getOrCreateCart(userId)

  const existingItem = cart.items.find(
    item =>
      item.product.toString() === product._id.toString() &&
      isSameVariant(item.variant, variant._id)
  )

  const newQuantity = existingItem ? existingItem.quantity + quantity : quantity

  validateStock(variant, newQuantity)

  if (existingItem) {
    existingItem.quantity = newQuantity
  } else {
    cart.items.push({ product: product._id, variant: variant._id, quantity })
  }

  await cart.save()

  return getCart(userId)
}

// UPDATE CART ITEM QUANTITY
export const updateCartItem = async ({ userId, itemId, quantity }) => {
  const cart = await Cart.findOne({ user: userId })

  if (!cart) {
    throw new ApiError(404, 'Cart not found')
  }

  const item = findCartItem(cart, itemId)

  const { variant } = await getValidProductVariant(item.product, item.variant)
  validateStock(variant, quantity)

  item.quantity = quantity
  await cart.save()

  return getCart(userId)
}

// REMOVE ONE CART ITEM
export const removeCartItem = async ({ userId, itemId }) => {
  if (!mongoose.isValidObjectId(itemId)) {
    throw new ApiError(400, 'Invalid cart item ID')
  }

  const cart = await Cart.findOne({ user: userId })

  if (!cart) {
    throw new ApiError(404, 'Cart not found')
  }

  const item = findCartItem(cart, itemId)

  item.deleteOne()
  await cart.save()

  return getCart(userId)
}

// CLEAR ENTIRE CART
export const clearCart = async userId => {
  const cart = await Cart.findOne({ user: userId })

  if (!cart) return emptyCart()

  cart.items = []
  await cart.save()

  return getCart(userId)
}
