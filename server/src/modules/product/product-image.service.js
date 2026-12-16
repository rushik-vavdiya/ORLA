import mongoose from 'mongoose'
import Product from './product.model.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  uploadToCloudinary,
  deleteFromCloudinary
} from '../upload/upload.service.js'

const MAX_IMAGES = 10

export const addProductImage = async ({ productId, sellerId, file, altText = '' }) => {
  const product = await Product.findOne({
    _id: productId,
    seller: sellerId,
    status: mongoose.trusted({ $ne: 'archived' }) // $ne = not equal
  })

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  if (product.images.length >= MAX_IMAGES) {
    throw new ApiError(400, 'Maximum 10 images allowed')
  }

  const image = await uploadToCloudinary(file.buffer, 'markethub/products')

  try {
    product.images.push({
      url: image.url,
      publicId: image.publicId,
      altText: altText,
      position: product.images.length
    })

    await product.save()
  } catch (error) {
    // Saving failed, so remove the uploaded file
    try {
      await deleteFromCloudinary(image.publicId)
    } catch {
      // Ignore cleanup failure
    }

    throw error
  }

  return product.images
}
