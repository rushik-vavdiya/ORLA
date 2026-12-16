import mongoose from 'mongoose'
import Product from '../product/product.model.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  deleteFromCloudinary,
  uploadToCloudinary
} from '../upload/upload.service.js'
import Variant from './variant.model.js'

const VARIANT_FIELDS = 'productId variantName sku price comparablePrice stock images'

// Product cards only show colour / size, so they skip the photos
export const CARD_VARIANT_FIELDS = 'productId variantName price stock'

// Copies the cheapest price and the total stock of the variants onto the product.
// Call this after a variant is created, changed, deleted or sold.
export const syncProductSummary = async (productId, session = null) => {
  const variants = await Variant.find({ productId: productId }).session(session).lean()

  if (variants.length === 0) {
    return
  }

  let cheapest = variants[0]
  let totalStock = 0

  for (const variant of variants) {
    if (variant.price < cheapest.price) {
      cheapest = variant
    }

    totalStock = totalStock + variant.stock
  }

  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        sku: cheapest.sku,
        pricePaise: cheapest.price,
        compareAtPricePaise: cheapest.comparablePrice || null,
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

  const variants = await Variant.find({ productId: mongoose.trusted({ $in: productIds }) })
    .select(fields)
    .sort({ createdAt: 1, _id: 1 })
    .lean()

  // Group the variants by product id
  const variantsByProduct = new Map()

  for (const variant of variants) {
    const key = variant.productId.toString()

    if (!variantsByProduct.has(key)) {
      variantsByProduct.set(key, [])
    }

    variantsByProduct.get(key).push(variant)
  }

  return products.map(product => {
    const list = variantsByProduct.get(product._id.toString()) || []

    return { ...product, variants: list }
  })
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

// A product cannot have two variants with the same SKU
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

const getSellerVariant = async ({ variantId, sellerId }) => {
  const variant = await Variant.findOne({ _id: variantId, sellerId: sellerId })

  if (!variant) {
    throw new ApiError(404, 'Variant not found')
  }

  return variant
}

// The product must belong to this seller
const checkSellerProduct = async (productId, sellerId) => {
  const product = await Product.findOne({ _id: productId, seller: sellerId }).select('_id')

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }
}

export const createVariant = async ({ sellerId, variantData }) => {
  await checkSellerProduct(variantData.productId, sellerId)

  const variant = new Variant({ ...variantData, sellerId: sellerId, images: [] })

  await saveVariant(variant)
  await syncProductSummary(variant.productId)

  return variant
}

export const getVariants = async ({ sellerId, productId }) => {
  const filter = { sellerId: sellerId }

  if (productId) {
    await checkSellerProduct(productId, sellerId)
    filter.productId = productId
  }

  const variants = await Variant.find(filter)
    .populate('productId', 'title slug')
    .sort({ createdAt: -1 })
    .lean()

  return variants
}

export const getVariantById = async ({ variantId, sellerId }) => {
  const variant = await getSellerVariant({ variantId, sellerId })

  return variant.populate('productId', 'title slug')
}

export const updateVariant = async ({ variantId, sellerId, updateData }) => {
  const variant = await getSellerVariant({ variantId, sellerId })

  // Copy the new values onto the variant
  Object.assign(variant, updateData)

  await saveVariant(variant)
  await syncProductSummary(variant.productId)

  return variant
}

export const deleteVariant = async ({ variantId, sellerId }) => {
  const variant = await getSellerVariant({ variantId, sellerId })

  for (const image of variant.images) {
    await deleteFromCloudinary(image.publicId)
  }

  await variant.deleteOne()
  await syncProductSummary(variant.productId)

  return variant
}

export const addVariantImage = async ({ variantId, sellerId, file }) => {
  const variant = await getSellerVariant({ variantId, sellerId })

  if (variant.images.length >= 10) {
    throw new ApiError(400, 'Maximum 10 variant images allowed')
  }

  const image = await uploadToCloudinary(file.buffer, 'markethub/variants')

  try {
    variant.images.push(image)
    await variant.save()
  } catch (error) {
    // Saving failed, so remove the uploaded file
    await deleteFromCloudinary(image.publicId)
    throw error
  }

  return variant.images
}

export const deleteVariantImage = async ({ variantId, imageId, sellerId }) => {
  const variant = await getSellerVariant({ variantId, sellerId })
  const image = variant.images.id(imageId)

  if (!image) {
    throw new ApiError(404, 'Variant image not found')
  }

  await deleteFromCloudinary(image.publicId)
  image.deleteOne()
  await variant.save()

  return variant.images
}
