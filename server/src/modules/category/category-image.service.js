import { ApiError } from '../../utils/ApiError.js'
import {
  deleteFromCloudinary,
  uploadToCloudinary
} from '../upload/upload.service.js'
import Category from './category.model.js'

const findCategory = async categoryId => {
  const category = await Category.findById(categoryId)

  if (!category) {
    throw new ApiError(404, 'Category not found')
  }

  return category
}

// type is 'banner' or 'main'. Uploading again replaces the old image.
export const uploadCategoryImage = async ({ categoryId, type, file }) => {
  const category = await findCategory(categoryId)
  const image = await uploadToCloudinary(file.buffer, 'markethub/categories')
  let oldPublicId

  if (type === 'banner') {
    oldPublicId = category.bannerImagePublicId
    category.bannerImage = image.url
    category.bannerImagePublicId = image.publicId
  } else {
    oldPublicId = category.mainImagePublicId
    category.mainImage = image.url
    category.mainImagePublicId = image.publicId
  }

  await category.save()
  await deleteFromCloudinary(oldPublicId)

  return category
}

export const deleteCategoryImage = async ({ categoryId, type }) => {
  const category = await findCategory(categoryId)
  let oldPublicId

  if (type === 'banner') {
    oldPublicId = category.bannerImagePublicId
    category.bannerImage = ''
    category.bannerImagePublicId = ''
  } else {
    oldPublicId = category.mainImagePublicId
    category.mainImage = ''
    category.mainImagePublicId = ''
  }

  await category.save()
  await deleteFromCloudinary(oldPublicId)

  return category
}
