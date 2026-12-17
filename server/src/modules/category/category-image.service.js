import { ApiError } from '../../utils/ApiError.js'
import {
  deleteFromCloudinary,
  uploadToCloudinary
} from '../upload/upload.service.js'
import Category from './category.model.js'

// Loads a category or throws if it does not exist
const findCategoryById = async categoryId => {
  const category = await Category.findById(categoryId)

  if (!category) {
    throw new ApiError(404, 'Category not found')
  }

  return category
}

// Returns the Mongoose field names for banner or main image
const getImageFieldNames = type => {
  if (type === 'banner') {
    return {
      urlField: 'bannerImage',
      publicIdField: 'bannerImagePublicId'
    }
  }

  return {
    urlField: 'mainImage',
    publicIdField: 'mainImagePublicId'
  }
}

// Uploads a new image for banner or main; replaces the previous Cloudinary file
export const uploadCategoryImage = async ({ categoryId, type, file }) => {
  const category = await findCategoryById(categoryId)
  const image = await uploadToCloudinary(file.buffer, 'markethub/categories')
  const { urlField, publicIdField } = getImageFieldNames(type)
  const previousPublicId = category[publicIdField]

  category[urlField] = image.url
  category[publicIdField] = image.publicId

  await category.save()
  await deleteFromCloudinary(previousPublicId)

  return category
}

// Clears banner or main image fields and deletes the file from Cloudinary
export const deleteCategoryImage = async ({ categoryId, type }) => {
  const category = await findCategoryById(categoryId)
  const { urlField, publicIdField } = getImageFieldNames(type)
  const previousPublicId = category[publicIdField]

  category[urlField] = ''
  category[publicIdField] = ''

  await category.save()
  await deleteFromCloudinary(previousPublicId)

  return category
}