// Variants = per-SKU rows. Product cards use syncProductSummary() for price/stock totals.
import mongoose from 'mongoose'
import Product from '../product/product.model.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  deleteFromCloudinary,
  uploadToCloudinary
} from '../upload/upload.service.js'
import Variant from './variant.model.js'

const VARIANT_FIELDS = 'productId variantName sku price comparablePrice stock images'

const MAX_IMAGES = 10

// "Chalk / 10" -> "chalk". A name without "/" is a size only, so it has no color ("").
// Matches how the shop and the seller panel read variant names.
export const colorOf = name => {
  const parts = String(name || '').split('/')
  return parts.length > 1 ? parts[0].trim().toLowerCase() : ''
}

// Photos can be shared by every variant of a color, so a file is only
// removed from Cloudinary once no variant shows it any more.
const deleteImageIfUnused = async publicId => {
  const stillUsed = await Variant.exists({ 'images.publicId': publicId })

  if (!stillUsed) {
    await deleteFromCloudinary(publicId)
  }
}

// The photos every one of these variants has (the color's shared photos)
const sharedImages = variants => {
  if (variants.length === 0) {
    return []
  }

  return variants[0].images.filter(image =>
    variants.every(variant => variant.images.some(item => item.publicId === image.publicId))
  )
}

// Product cards only show colour / size, so they skip the photos
export const CARD_VARIANT_FIELDS = 'productId variantName price stock'

// Copies the cheapest price and the total stock of the variants onto the product.
// Call this after a variant is created, changed, deleted or sold.
export const syncProductSummary = async (productId, session = null) => {
  // Step 1 — Load all variants for this product (optional session = same transaction as orders).
  const variants = await Variant.find({ productId: productId }).session(session).lean()

  // Step 2 — No variants means nothing to copy onto the product document.
  if (variants.length === 0) {
    return
  }

  // Step 3 — Cheapest variant drives the product card price, SKU, and compare-at price.
  let cheapestVariant = variants[0]
  let totalStock = 0

  for (const variant of variants) {
    if (variant.price < cheapestVariant.price) {
      cheapestVariant = variant
    }

    // Step 4 — Total stock on the product = sum of every variant's stock.
    totalStock = totalStock + variant.stock
  }

  // Step 5 — Persist summary fields on Product (shop listing reads these).
  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        sku: cheapestVariant.sku,
        pricePaise: cheapestVariant.price,
        compareAtPricePaise: cheapestVariant.comparablePrice || null,
        stockQuantity: totalStock,
        trackInventory: true
      }
    },
    { session }
  )
}

// Adds a "variants" list to every product, using one query for all of them
export const attachVariants = async (products, fields = VARIANT_FIELDS) => {
  const productIds = products.map(product => product._id)

  // One query for every product id, then group in memory (avoids N+1 queries).
  const variants = await Variant.find({ productId: mongoose.trusted({ $in: productIds }) })
    .select(fields)
    .sort({ createdAt: 1, _id: 1 })
    .lean()

  const variantsByProduct = new Map()

  for (const variant of variants) {
    const productKey = variant.productId.toString()

    if (!variantsByProduct.has(productKey)) {
      variantsByProduct.set(productKey, [])
    }

    variantsByProduct.get(productKey).push(variant)
  }

  const productsWithVariants = []

  for (const product of products) {
    const variantList = variantsByProduct.get(product._id.toString()) || []

    productsWithVariants.push({ ...product, variants: variantList })
  }

  return productsWithVariants
}

// A variant in the shape the cart and orders use
export const toBuyable = variant => {
  return {
    _id: variant._id,
    name: variant.variantName,
    sku: variant.sku,
    pricePaise: variant.price,
    compareAtPricePaise: variant.comparablePrice || null,
    stockQuantity: variant.stock,
    trackInventory: true
  }
}

// Saves a variant and turns duplicate SKU errors into a friendly message
const saveVariant = async variant => {
  try {
    await variant.save()
  } catch (error) {
    // 11000 = duplicate value
    if (error.code === 11000) {
      throw new ApiError(409, 'This product already has a variant with this SKU')
    }

    throw error
  }
}

// Loads a variant that belongs to this seller, or throws if missing
const findSellerVariant = async ({ variantId, sellerId }) => {
  const variant = await Variant.findOne({ _id: variantId, sellerId: sellerId })

  if (!variant) {
    throw new ApiError(404, 'Variant not found')
  }

  return variant
}

// Ownership: product.seller must match the logged-in seller (same 404 if missing).
const assertSellerOwnsProduct = async (productId, sellerId) => {
  const ownedProduct = await Product.findOne({ _id: productId, seller: sellerId }).select('_id')

  if (!ownedProduct) {
    throw new ApiError(404, 'Product not found')
  }
}

// Creates a new variant for one of the seller's products
export const createVariant = async ({ sellerId, variantData }) => {
  await assertSellerOwnsProduct(variantData.productId, sellerId)

  // A new size of an existing color starts with that color's shared photos
  const siblings = await Variant.find({ productId: variantData.productId }).select('variantName images')
  const color = colorOf(variantData.variantName)
  const sameColor = siblings.filter(sibling => colorOf(sibling.variantName) === color)
  const images = sharedImages(sameColor)
    .slice(0, MAX_IMAGES)
    .map(image => ({ url: image.url, publicId: image.publicId }))

  const variant = new Variant({ ...variantData, sellerId: sellerId, images })

  await saveVariant(variant)
  await syncProductSummary(variant.productId)

  return variant
}

// Lists variants for a seller, optionally filtered to one product
export const getVariants = async ({ sellerId, productId }) => {
  const filter = { sellerId: sellerId }

  if (productId) {
    await assertSellerOwnsProduct(productId, sellerId)
    filter.productId = productId
  }

  const variants = await Variant.find(filter)
    .populate('productId', 'title slug')
    .sort({ createdAt: -1 })
    .lean()

  return variants
}

// Returns one variant by id for the seller
export const getVariantById = async ({ variantId, sellerId }) => {
  const variant = await findSellerVariant({ variantId, sellerId })

  return variant.populate('productId', 'title slug')
}

// Updates fields on a seller's variant
export const updateVariant = async ({ variantId, sellerId, updateData }) => {
  const variant = await findSellerVariant({ variantId, sellerId })

  Object.assign(variant, updateData)

  await saveVariant(variant)
  await syncProductSummary(variant.productId)

  return variant
}

// Deletes a variant and its Cloudinary images
export const deleteVariant = async ({ variantId, sellerId }) => {
  const variant = await findSellerVariant({ variantId, sellerId })

  await variant.deleteOne()

  for (const image of variant.images) {
    await deleteImageIfUnused(image.publicId)
  }

  await syncProductSummary(variant.productId)

  return variant
}

// Uploads one image and appends it to the variant
export const addVariantImage = async ({ variantId, sellerId, file }) => {
  const variant = await findSellerVariant({ variantId, sellerId })

  if (variant.images.length >= MAX_IMAGES) {
    throw new ApiError(400, 'Maximum 10 variant images allowed')
  }

  const image = await uploadToCloudinary(file.buffer, 'markethub/variants')

  try {
    variant.images.push(image)
    await variant.save()
  } catch (error) {
    await deleteFromCloudinary(image.publicId)
    throw error
  }

  return variant.images
}

// Removes one variant image from Cloudinary and the document
export const deleteVariantImage = async ({ variantId, imageId, sellerId }) => {
  const variant = await findSellerVariant({ variantId, sellerId })
  const image = variant.images.id(imageId)

  if (!image) {
    throw new ApiError(404, 'Variant image not found')
  }

  const { publicId } = image
  image.deleteOne()
  await variant.save()
  await deleteImageIfUnused(publicId)

  return variant.images
}

// Every variant of one color in one of the seller's products
const findColorVariants = async ({ sellerId, productId, color }) => {
  await assertSellerOwnsProduct(productId, sellerId)

  const key = String(color || '').trim().toLowerCase()
  const variants = await Variant.find({ productId: productId, sellerId: sellerId })
  const matching = variants.filter(variant => colorOf(variant.variantName) === key)

  if (matching.length === 0) {
    throw new ApiError(404, 'No variants found for this color')
  }

  return matching
}

const imagesOf = variants =>
  variants.map(variant => ({ id: variant._id, images: variant.images }))

// Uploads one photo once and adds it to every variant of the color
export const addColorImage = async ({ sellerId, productId, color, file }) => {
  const variants = await findColorVariants({ sellerId, productId, color })

  if (variants.some(variant => variant.images.length >= MAX_IMAGES)) {
    throw new ApiError(400, `A variant of this color already has ${MAX_IMAGES} images. Delete one first.`)
  }

  const image = await uploadToCloudinary(file.buffer, 'markethub/variants')

  try {
    for (const variant of variants) {
      variant.images.push({ url: image.url, publicId: image.publicId })
      await variant.save()
    }
  } catch (error) {
    // Undo the ones already saved so the color stays consistent
    await Variant.updateMany(
      { _id: mongoose.trusted({ $in: variants.map(variant => variant._id) }) },
      { $pull: { images: { publicId: image.publicId } } }
    )
    await deleteFromCloudinary(image.publicId)
    throw error
  }

  return imagesOf(variants)
}

// Removes one photo from every variant of the color
export const deleteColorImage = async ({ sellerId, productId, color, publicId }) => {
  const variants = await findColorVariants({ sellerId, productId, color })
  const ids = variants.map(variant => variant._id)

  await Variant.updateMany(
    { _id: mongoose.trusted({ $in: ids }) },
    { $pull: { images: { publicId: publicId } } }
  )
  await deleteImageIfUnused(publicId)

  const updated = await Variant.find({ _id: mongoose.trusted({ $in: ids }) }).select('images').lean()

  return updated.map(variant => ({ id: variant._id, images: variant.images }))
}