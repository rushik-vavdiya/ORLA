import mongoose from 'mongoose'
import Product from './product.model.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  uploadToCloudinary,
  deleteFromCloudinary
} from '../upload/upload.service.js'

const MAX_IMAGES = 10

// Loads a seller-owned product that is allowed to receive new images.
const findProductForImageUpload = async (productId, sellerId) => {
  const product = await Product.findOne({
    _id: productId,
    seller: sellerId,
    status: mongoose.trusted({ $ne: 'archived' })
  })

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  return product
}

// Appends one image to the product document and rolls back Cloudinary on save failure.
const appendImageAndSave = async (product, cloudinaryImage, altText) => {
  try {
    product.images.push({
      url: cloudinaryImage.url,
      publicId: cloudinaryImage.publicId,
      altText: altText,
      position: product.images.length
    })

    await product.save()
  } catch (error) {
    try {
      await deleteFromCloudinary(cloudinaryImage.publicId)
    } catch {
      // Ignore cleanup failure
    }

    throw error
  }
}

// Uploads a new image for a seller product and returns the updated images array.
export const addProductImage = async ({ productId, sellerId, file, altText = '' }) => {
  const product = await findProductForImageUpload(productId, sellerId)

  if (product.images.length >= MAX_IMAGES) {
    throw new ApiError(400, 'Maximum 10 images allowed')
  }

  const cloudinaryImage = await uploadToCloudinary(file.buffer, 'markethub/products')

  await appendImageAndSave(product, cloudinaryImage, altText)

  return product.images
}