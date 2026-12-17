import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import Product from '../product/product.model.js'
import Category from './category.model.js'
import { refreshPaths } from './category-path.js'

const CATEGORY_LIST_FIELDS =
  'userId name slug path description parent bannerImage mainImage status createdAt updatedAt'

// The parent category must exist and be active
const assertActiveParentCategory = async parentId => {
  const parent = await Category.findOne({ _id: parentId, status: 'active' })

  if (!parent) {
    throw new ApiError(400, 'Parent category not found or inactive')
  }

  return parent
}

// The children of a removed category move up to its parent
const moveChildrenUp = async category => {
  await Category.updateMany({ parent: category._id }, { parent: category.parent })
  await refreshPaths()
}

// All the given category ids must be active (products use this)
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

// Admin creates a new category in the tree
export const createCategory = async ({ userId, name, slug, description, parent }) => {
  const existingCategory = await Category.findOne({ slug: slug })

  if (existingCategory) {
    throw new ApiError(400, 'Category with this slug already exists')
  }

  let parentId = null

  if (parent) {
    await assertActiveParentCategory(parent)
    parentId = parent
  }

  const category = await Category.create({
    userId,
    name,
    slug,
    description,
    parent: parentId
  })

  await refreshPaths()

  return Category.findById(category._id).lean()
}

// Lists all active categories for the storefront
export const getCategories = async () => {
  const categories = await Category.find({ status: 'active' })
    .select(CATEGORY_LIST_FIELDS)
    .sort({ name: 1 })
    .lean()

  return categories
}

// One active category by id
export const getCategoryById = async categoryId => {
  const category = await Category.findOne({ _id: categoryId, status: 'active' }).lean()

  if (!category) {
    throw new ApiError(404, 'Category not found or inactive')
  }

  return category
}

// Admin updates a category's fields or parent
export const updateCategory = async (categoryId, updateData) => {
  const category = await Category.findById(categoryId)

  if (!category) {
    throw new ApiError(404, 'Category not found')
  }

  if (updateData.parent) {
    if (updateData.parent.toString() === category._id.toString()) {
      throw new ApiError(400, 'A category cannot be its own parent')
    }

    const parent = await assertActiveParentCategory(updateData.parent)

    if (parent.path.startsWith(`${category.path}/`)) {
      throw new ApiError(400, 'A category cannot be moved inside its own child')
    }
  }

  Object.assign(category, updateData)
  await category.save()

  if (updateData.status === 'inactive') {
    await moveChildrenUp(category)
  } else {
    await refreshPaths()
  }

  return Category.findById(categoryId).lean()
}

// Soft-delete: marks inactive and reparents children
export const deleteCategory = async categoryId => {
  const category = await Category.findById(categoryId)

  if (!category) {
    throw new ApiError(404, 'Category not found')
  }

  const hasActiveProduct = await Product.exists({ categories: categoryId, status: 'active' })

  if (hasActiveProduct) {
    throw new ApiError(409, 'Cannot deactivate category with active products')
  }

  category.status = 'inactive'
  await category.save()
  await moveChildrenUp(category)

  return category
}