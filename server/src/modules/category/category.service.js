import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Product from '../product/product.model.js'
import Category from './category.model.js'

const CATEGORY_LIST_FIELDS =
  'userId name slug description parent bannerImage mainImage status createdAt updatedAt'

// The parent category must exist and be active
const checkParentCategory = async parentId => {
  const parent = await Category.findOne({ _id: parentId, status: 'active' })

  if (!parent) {
    throw new ApiError(400, 'Parent category not found or inactive')
  }
}

// All the given category ids must be active (products use this)
export const checkActiveCategories = async (
  categoryIds,
  message = 'One or more categories are invalid or inactive'
) => {
  const activeCount = await Category.countDocuments({
    _id: mongoose.trusted({ $in: categoryIds }), // $in means "any of these"
    status: 'active'
  })

  if (activeCount !== categoryIds.length) {
    throw new ApiError(400, message)
  }
}

export const createCategory = async ({ userId, name, slug, description, parent }) => {
  const existingCategory = await Category.findOne({ slug: slug })

  if (existingCategory) {
    throw new ApiError(400, 'Category with this slug already exists')
  }

  let parentId = null

  if (parent) {
    await checkParentCategory(parent)
    parentId = parent
  }

  const category = await Category.create({
    userId,
    name,
    slug,
    description,
    parent: parentId
  })

  return category
}

export const getCategories = async () => {
  const categories = await Category.find({ status: 'active' })
    .select(CATEGORY_LIST_FIELDS)
    .sort({ name: 1 }) // A to Z
    .lean()

  return categories
}

export const getCategoryById = async categoryId => {
  const category = await Category.findOne({ _id: categoryId, status: 'active' }).lean()

  if (!category) {
    throw new ApiError(404, 'Category not found or inactive')
  }

  return category
}

export const updateCategory = async (categoryId, updateData) => {
  const category = await Category.findById(categoryId)

  if (!category) {
    throw new ApiError(404, 'Category not found')
  }

  if (updateData.parent) {
    if (updateData.parent.toString() === category._id.toString()) {
      throw new ApiError(400, 'A category cannot be its own parent')
    }

    await checkParentCategory(updateData.parent)
  }

  // Copy the new values onto the category
  Object.assign(category, updateData)
  await category.save()

  return category
}

// We do not remove the category, we only make it inactive
export const deleteCategory = async categoryId => {
  const category = await Category.findById(categoryId)

  if (!category) {
    throw new ApiError(404, 'Category not found')
  }

  const hasActiveChild = await Category.exists({ parent: categoryId, status: 'active' })

  if (hasActiveChild) {
    throw new ApiError(409, 'Cannot deactivate category with active child categories')
  }

  const hasActiveProduct = await Product.exists({ categories: categoryId, status: 'active' })

  if (hasActiveProduct) {
    throw new ApiError(409, 'Cannot deactivate category with active products')
  }

  category.status = 'inactive'
  await category.save()

  return category
}
