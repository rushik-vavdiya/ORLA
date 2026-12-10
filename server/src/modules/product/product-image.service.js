import Product from './product.model.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  uploadToCloudinary,
  deleteFromCloudinary
} from '../upload/upload.service.js'

const MAX_IMAGES = 10

export const addProductImage = async ({
  productId,
  sellerId,
  file,
  altText = ''
}) => {
  const product = await Product.findOne({
    _id: productId,
    seller: sellerId,
    status: { $ne: 'archived' }
  })

  if (!product) {
    throw new ApiError(404, 'Product not found')
  }

  if (product.images.length >= MAX_IMAGES) {
    throw new ApiError(400, 'Maximum 10 images allowed')
  }

  const uploadedImage = await uploadToCloudinary(
    file.buffer,
    'markethub/products'
  )

  try {
    product.images.push({
      ...uploadedImage,
      altText,
      position: product.images.length
    })

    await product.save()
  } catch (error) {
    // Remove the uploaded file so it is not left behind without a product
    try {
      await deleteFromCloudinary(uploadedImage.publicId)
    } catch {
      // Ignore cleanup failure
    }

    throw error
  }

  return product.images
}
