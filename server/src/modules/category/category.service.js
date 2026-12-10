import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Product from '../product/product.model.js'
import Category from './category.model.js'

const CATEGORY_LIST_FIELDS =
  'userId name slug description parent bannerImage mainImage images status createdAt updatedAt'

// Makes sure the parent category exists and is active
const checkParentCategory = async parentId => {
  const parentCategory = await Category.findOne({
    _id: parentId,
    status: 'active'
  })

  if (!parentCategory) {
    throw new ApiError(400, 'Parent category not found or inactive')
  }
}

// Throws if any of the category ids does not exist or is not active
export const checkActiveCategories = async (
  categoryIds,
  message = 'One or more categories are invalid or inactive'
) => {
  const activeCount = await Category.countDocuments({
    _id: mongoose.trusted({ $in: categoryIds }),
    status: 'active'
  })

  if (activeCount !== categoryIds.length) {
    throw new ApiError(400, message)
  }
}

export const createCategory = async ({ userId, name, slug, description, parent }) => {
  const existingCategory = await Category.findOne({ slug })

  if (existingCategory) {
    throw new ApiError(400, 'Category with this slug already exists')
  }

  if (parent) {
    await checkParentCategory(parent)
  }

  return Category.create({
    userId,
    name,
    slug,
    description,
    parent: parent ?? null
  })
}

export const getCategories = async () => {
  return Category.find({ status: 'active' })
    .select(CATEGORY_LIST_FIELDS)
    .sort({ name: 1 })
    .lean()
}

export const getCategoryById = async categoryId => {
  const category = await Category.findOne({
    _id: categoryId,
    status: 'active'
  }).lean()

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

  if (updateData.parent != null) {
    const isOwnParent = updateData.parent.toString() === category._id.toString()

    if (isOwnParent) {
      throw new ApiError(400, 'A category cannot be its own parent')
    }

    await checkParentCategory(updateData.parent)
  }

  Object.assign(category, updateData)
  return category.save()
}

export const deleteCategory = async categoryId => {
  const category = await Category.findById(categoryId)

  if (!category) {
    throw new ApiError(404, 'Category not found')
  }

  const hasActiveChild = await Category.exists({
    parent: categoryId,
    status: 'active'
  })

  if (hasActiveChild) {
    throw new ApiError(
      409,
      'Cannot deactivate category with active child categories'
    )
  }

  const hasActiveProduct = await Product.exists({
    categories: categoryId,
    status: 'active'
  })

  if (hasActiveProduct) {
    throw new ApiError(409, 'Cannot deactivate category with active products')
  }

  category.status = 'inactive'
  return category.save()
}
