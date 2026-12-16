import mongoose from 'mongoose'
import Cart from './cart.model.js'
import Product from '../product/product.model.js'
import Variant from '../variants/variant.model.js'
import { toBuyable } from '../variants/variant.service.js'
import { ApiError } from '../../utils/ApiError.js'

const PRODUCT_FIELDS =
  'title slug images status sku pricePaise compareAtPricePaise stockQuantity trackInventory'

// A price must be a whole number above 0
const isValidPrice = price => {
  return Number.isInteger(price) && price > 0
}

// Two variant ids are the same when both are empty, or both have the same value
const isSameVariant = (first, second) => {
  if (first == null || second == null) {
    return first == second
  }

  return first.toString() === second.toString()
}

// A product without variants uses its own price and stock
const productToVariant = product => {
  return {
    _id: null,
    sku: product.sku,
    pricePaise: product.pricePaise,
    compareAtPricePaise: product.compareAtPricePaise,
    stockQuantity: product.stockQuantity,
    trackInventory: product.trackInventory
  }
}

// Finds the product and the chosen variant, and checks they can be bought
const getValidProductVariant = async (productId, variantId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw new ApiError(400, 'Invalid product or variant ID')
  }

  if (variantId != null && !mongoose.isValidObjectId(variantId)) {
    throw new ApiError(400, 'Invalid product or variant ID')
  }

  const product = await Product.findOne({ _id: productId, status: 'active' }).select(PRODUCT_FIELDS)

  if (!product) {
    throw new ApiError(404, 'Product not found or unavailable')
  }

  const hasVariants = await Variant.exists({ productId: productId })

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

  const savedVariant = await Variant.findOne({ _id: variantId, productId: productId })

  if (!savedVariant) {
    throw new ApiError(404, 'Product variant not found')
  }

  const variant = toBuyable(savedVariant)

  if (!isValidPrice(variant.pricePaise)) {
    throw new ApiError(400, 'Product has an invalid price')
  }

  return { product, variant }
}

const checkQuantity = quantity => {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new ApiError(400, 'Quantity must be between 1 and 99')
  }
}

// Checks the quantity, and the stock when stock is tracked
const validateStock = (variant, quantity) => {
  checkQuantity(quantity)

  if (variant.trackInventory && variant.stockQuantity < quantity) {
    throw new ApiError(409, 'Insufficient stock')
  }
}

// Each user has one cart. Create it if it does not exist yet.
const getOrCreateCart = async userId => {
  try {
    const cart = await Cart.findOneAndUpdate(
      { user: userId },
      { $setOnInsert: { user: userId, items: [] } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return cart
  } catch (error) {
    // 11000 = two requests at once, and the other one created the cart
    if (error.code === 11000) {
      const cart = await Cart.findOne({ user: userId })

      if (cart) {
        return cart
      }
    }

    throw error
  }
}

const findCart = async userId => {
  const cart = await Cart.findOne({ user: userId })

  if (!cart) {
    throw new ApiError(404, 'Cart not found')
  }

  return cart
}

const findCartItem = (cart, itemId) => {
  const item = cart.items.id(itemId)

  if (!item) {
    throw new ApiError(404, 'Cart item not found')
  }

  return item
}

// Makes one line of the cart for the client. Returns null if it cannot be shown.
const buildCartLine = (item, variantsById) => {
  const product = item.product

  if (!product || product.status !== 'active') {
    return null
  }

  let variant = null

  if (item.variant == null) {
    variant = productToVariant(product)
    variant.name = ''
  } else {
    const savedVariant = variantsById.get(item.variant.toString())

    if (savedVariant) {
      variant = toBuyable(savedVariant)
    }
  }

  if (!variant || variant.pricePaise == null) {
    return null
  }

  let image = null

  if (product.images && product.images[0]) {
    image = product.images[0].url
  }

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
    available: !variant.trackInventory || variant.stockQuantity >= item.quantity
  }
}

// The cart with the latest product details and prices
export const getCart = async userId => {
  const cart = await Cart.findOne({ user: userId })
    .populate({ path: 'items.product', select: PRODUCT_FIELDS })
    .lean()

  if (!cart) {
    return { items: [], subtotalPaise: 0, totalItems: 0 }
  }

  // Load all the variants of the cart in one query
  const variantIds = []

  for (const item of cart.items) {
    if (item.variant) {
      variantIds.push(item.variant)
    }
  }

  const variants = await Variant.find({ _id: mongoose.trusted({ $in: variantIds }) }).lean()

  // A Map lets us find a variant quickly by its id
  const variantsById = new Map()

  for (const variant of variants) {
    variantsById.set(variant._id.toString(), variant)
  }

  const items = []
  let subtotalPaise = 0
  let totalItems = 0

  for (const item of cart.items) {
    const line = buildCartLine(item, variantsById)

    if (line) {
      items.push(line)
      subtotalPaise = subtotalPaise + line.lineTotalPaise
      totalItems = totalItems + line.quantity
    }
  }

  return { items, subtotalPaise, totalItems }
}

export const addToCart = async ({ userId, productId, variantId, quantity }) => {
  checkQuantity(quantity)

  const { product, variant } = await getValidProductVariant(productId, variantId)
  const cart = await getOrCreateCart(userId)

  // Is this product (with this variant) already in the cart?
  const existingItem = cart.items.find(item => {
    const sameProduct = item.product.toString() === product._id.toString()

    return sameProduct && isSameVariant(item.variant, variant._id)
  })

  if (existingItem) {
    const newQuantity = existingItem.quantity + quantity

    validateStock(variant, newQuantity)
    existingItem.quantity = newQuantity
  } else {
    validateStock(variant, quantity)
    cart.items.push({ product: product._id, variant: variant._id, quantity: quantity })
  }

  await cart.save()

  return getCart(userId)
}

export const updateCartItem = async ({ userId, itemId, quantity }) => {
  const cart = await findCart(userId)
  const item = findCartItem(cart, itemId)

  const { variant } = await getValidProductVariant(item.product, item.variant)
  validateStock(variant, quantity)

  item.quantity = quantity
  await cart.save()

  return getCart(userId)
}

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

export const clearCart = async userId => {
  const cart = await Cart.findOne({ user: userId })

  if (!cart) {
    return { items: [], subtotalPaise: 0, totalItems: 0 }
  }

  cart.items = []
  await cart.save()

  return getCart(userId)
}
