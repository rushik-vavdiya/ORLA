import { ApiError } from '../../utils/ApiError.js'
import {
  deleteFromCloudinary,
  uploadToCloudinary
} from '../upload/upload.service.js'
import Category from './category.model.js'

const MAX_IMAGES = 10

export const addCategoryImage = async ({ categoryId, file, altText = '' }) => {
  const category = await Category.findById(categoryId)

  if (!category) {
    throw new ApiError(404, 'Category not found')
  }

  if (category.images.length >= MAX_IMAGES) {
    throw new ApiError(400, 'Maximum 10 images allowed')
  }

  const uploadedImage = await uploadToCloudinary(
    file.buffer,
    'markethub/categories'
  )

  try {
    category.images.push({
      ...uploadedImage,
      altText,
      position: category.images.length
    })

    await category.save()
  } catch (error) {
    // Remove the uploaded file so it is not left behind without a category
    try {
      await deleteFromCloudinary(uploadedImage.publicId)
    } catch {
      // Ignore cleanup failure
    }

    throw error
  }

  return category.images
}
