import mongoose from 'mongoose'
import Product from '../product/product.model.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  deleteFromCloudinary,
  uploadToCloudinary
} from '../upload/upload.service.js'
import Variant from './variant.model.js'

const VARIANT_FIELDS =
  'productId variantName sku price comparablePrice stock images'

// Product cards only offer colour / size choices, so lists skip the photos
export const CARD_VARIANT_FIELDS = 'productId variantName price stock'

// The product keeps a summary of its variants (cheapest price, total stock)
// so lists, filters and sorting do not have to look at variants.
// Call this after a variant is created, changed, deleted or sold.
export const syncProductSummary = async (productId, session = null) => {
  const variants = await Variant.find({ productId }).session(session).lean()

  if (variants.length === 0) return

  const cheapest = variants.reduce((lowest, variant) =>
    variant.price < lowest.price ? variant : lowest
  )

  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        sku: cheapest.sku,
        pricePaise: cheapest.price,
        compareAtPricePaise: cheapest.comparablePrice || null,
        stockQuantity: variants.reduce((total, variant) => total + variant.stock, 0),
        trackInventory: true
      }
    },
    { session }
  )
}

// Adds a "variants" list to every product (one query for all of them)
export const attachVariants = async (products, fields = VARIANT_FIELDS) => {
  const productIds = products.map(product => product._id)

  const variants = await Variant.find({
    productId: mongoose.trusted({ $in: productIds })
  })
    .select(fields)
    .sort({ createdAt: 1, _id: 1 })
    .lean()

  const variantsByProduct = new Map()

  for (const variant of variants) {
    const key = variant.productId.toString()
    variantsByProduct.set(key, [...(variantsByProduct.get(key) || []), variant])
  }

  return products.map(product => ({
    ...product,
    variants: variantsByProduct.get(product._id.toString()) || []
  }))
}

// The same variant in the shape the cart and orders use
export const toBuyable = variant => ({
  _id: variant._id,
  name: variant.variantName,
  sku: variant.sku,
  pricePaise: variant.price,
  compareAtPricePaise: variant.comparablePrice || null,
  stockQuantity: variant.stock,
  trackInventory: true
})

// A SKU can only be used once per product
const saveVariant = async variant => {
  try {
    await variant.save()
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'This product already has a variant with this SKU')
    }

    throw error
  }
}

const getSellerVariant = async ({ variantId, sellerId }) => {
  const variant = await Variant.findOne({ _id: variantId, sellerId })

  if (!variant) {
    throw new ApiError(404, 'Variant not found')
  }

  return variant
}

export const createVariant = async ({ sellerId, variantData }) => {
  const product = await Product.findOne({
    _id: variantData.productId,
    seller: sellerId
  }).select('_id')

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  const variant = new Variant({ ...variantData, sellerId, images: [] })
  await saveVariant(variant)
  await syncProductSummary(variant.productId)

  return variant
}

export const getVariants = async ({ sellerId, productId }) => {
  const filter = { sellerId }

  if (productId) {
    const product = await Product.findOne({
      _id: productId,
      seller: sellerId
    }).select('_id')

    if (!product) {
      throw new ApiError(404, 'Product not found')
    }

    filter.productId = productId
  }

  return Variant.find(filter)
    .populate('productId', 'title slug')
    .sort({ createdAt: -1 })
    .lean()
}

export const getVariantById = async ({ variantId, sellerId }) => {
  const variant = await getSellerVariant({ variantId, sellerId })
  return variant.populate('productId', 'title slug')
}

export const updateVariant = async ({
  variantId,
  sellerId,
  updateData
}) => {
  const variant = await getSellerVariant({ variantId, sellerId })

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

  const uploadedImage = await uploadToCloudinary(
    file.buffer,
    'markethub/variants'
  )

  try {
    variant.images.push(uploadedImage)
    await variant.save()
  } catch (error) {
    await deleteFromCloudinary(uploadedImage.publicId)
    throw error
  }

  return variant.images
}

export const deleteVariantImage = async ({
  variantId,
  imageId,
  sellerId
}) => {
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
