import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'

import {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory
} from './category.service.js'
import { addCategoryImage } from './category-image.service.js'

export const createCategoryController = asyncHandler(async (req, res) => {
  const category = await createCategory({
    ...req.validated.body,
    userId: req.auth.userId
  })

  return sendResponse(req, res, 201, 'Category created successfully', category)
})

export const getCategoriesController = asyncHandler(async (req, res) => {
  const categories = await getCategories()

  return sendResponse(req, res, 200, 'Categories fetched successfully', categories)
})

export const getCategoryByIdController = asyncHandler(async (req, res) => {
  const category = await getCategoryById(req.validated.params.categoryId)

  return sendResponse(req, res, 200, 'Category fetched successfully', category)
})

export const updateCategoryController = asyncHandler(async (req, res) => {
  const category = await updateCategory(
    req.validated.params.categoryId,
    req.validated.body
  )

  return sendResponse(req, res, 200, 'Category updated successfully', category)
})

export const deleteCategoryController = asyncHandler(async (req, res) => {
  await deleteCategory(req.validated.params.categoryId)

  return sendResponse(req, res, 200, 'Category deactivated successfully')
})

export const addCategoryImageController = asyncHandler(async (req, res) => {
  const images = await addCategoryImage({
    categoryId: req.validated.params.categoryId,
    file: req.file,
    altText: req.validated.body.altText ?? "",
  })

  return sendResponse(req, res, 201, 'Category image uploaded successfully', images)
})
