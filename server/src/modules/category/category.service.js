import mongoose from 'mongoose'
import { ApiError } from '../../utils/ApiError.js'
import { ensureUniqueSlug, generateSlug } from '../../utils/slug.js'
import Product from '../product/product.model.js'
import Category from './category.model.js'
import { refreshPaths } from './category-path.js'

const CATEGORY_LIST_FIELDS =
  'userId name slug path description parent bannerImage mainImage status createdAt updatedAt'

const assertActiveParentCategory = async parentId => {
  const parent = await Category.findOne({ _id: parentId, status: 'active' })

  if (!parent) {
    throw new ApiError(400, 'Parent category not found or inactive')
  }

  return parent
}

const moveChildrenUp = async category => {
  await Category.updateMany(
    { parent: category._id },
    { parent: category.parent }
  )
  await refreshPaths()
}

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

export const createCategory = async ({
  userId,
  name,
  slug,
  description,
  parent
}) => {
  const resolvedSlug = await ensureUniqueSlug({
    base: slug || name,
    exists: async candidate => Boolean(await Category.exists({ slug: candidate }))
  })

  if (!resolvedSlug) {
    throw new ApiError(400, 'Could not generate a category slug')
  }

  let parentId = null

  if (parent) {
    await assertActiveParentCategory(parent)
    parentId = parent
  }

  const category = await Category.create({
    userId,
    name,
    slug: resolvedSlug,
    description,
    parent: parentId
  })

  await refreshPaths()

  return Category.findById(category._id).lean()
}

export const getCategories = async () => {
  const categories = await Category.find({ status: 'active' })
    .select(CATEGORY_LIST_FIELDS)
    .sort({ name: 1 })
    .lean()

  return categories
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

  if (updateData.parent) {
    if (updateData.parent.toString() === category._id.toString()) {
      throw new ApiError(400, 'A category cannot be its own parent')
    }

    const parent = await assertActiveParentCategory(updateData.parent)

    if (parent.path.startsWith(`${category.path}/`)) {
      throw new ApiError(400, 'A category cannot be moved inside its own child')
    }
  }

  if (updateData.slug) {
    updateData.slug = generateSlug(updateData.slug)

    if (!updateData.slug) {
      throw new ApiError(400, 'Could not generate a category slug')
    }

    const slugTaken = await Category.exists({
      slug: updateData.slug,
      _id: mongoose.trusted({ $ne: category._id })
    })

    if (slugTaken) {
      throw new ApiError(400, 'Category with this slug already exists')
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

export const deleteCategory = async categoryId => {
  const category = await Category.findById(categoryId)

  if (!category) {
    throw new ApiError(404, 'Category not found')
  }

  const hasActiveProduct = await Product.exists({
    categories: categoryId,
    status: 'active'
  })

  if (hasActiveProduct) {
    throw new ApiError(409, 'Cannot deactivate category with active products')
  }

  category.status = 'inactive'
  await category.save()
  await moveChildrenUp(category)

  return category
}
