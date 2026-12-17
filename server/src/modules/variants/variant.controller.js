// HTTP handlers only — business logic lives in variant.service.js.
import { asyncHandler } from '../../utils/asyncHandler.js'
import { sendResponse } from '../../utils/sendResponse.js'
import {
  addColorImage,
  addVariantImage,
  createVariant,
  deleteColorImage,
  deleteVariant,
  deleteVariantImage,
  getVariantById,
  getVariants,
  updateVariant
} from './variant.service.js'

export const createVariantController = asyncHandler(async (req, res) => {
  const variant = await createVariant({
    sellerId: req.seller._id,
    variantData: req.validated.body
  })

  return sendResponse(req, res, 201, 'Variant created successfully', variant)
})

export const getVariantsController = asyncHandler(async (req, res) => {
  const variants = await getVariants({
    sellerId: req.seller._id,
    ...req.validated.query
  })

  return sendResponse(req, res, 200, 'Variants fetched successfully', variants)
})

export const getVariantByIdController = asyncHandler(async (req, res) => {
  const variant = await getVariantById({
    variantId: req.validated.params.variantId,
    sellerId: req.seller._id
  })

  return sendResponse(req, res, 200, 'Variant fetched successfully', variant)
})

export const updateVariantController = asyncHandler(async (req, res) => {
  const variant = await updateVariant({
    variantId: req.validated.params.variantId,
    sellerId: req.seller._id,
    updateData: req.validated.body
  })

  return sendResponse(req, res, 200, 'Variant updated successfully', variant)
})

export const deleteVariantController = asyncHandler(async (req, res) => {
  const variant = await deleteVariant({
    variantId: req.validated.params.variantId,
    sellerId: req.seller._id
  })

  return sendResponse(req, res, 200, 'Variant deleted successfully', variant)
})

export const addVariantImageController = asyncHandler(async (req, res) => {
  const images = await addVariantImage({
    variantId: req.validated.params.variantId,
    sellerId: req.seller._id,
    file: req.file
  })

  return sendResponse(req, res, 201, 'Variant image uploaded successfully', images)
})

export const deleteVariantImageController = asyncHandler(async (req, res) => {
  const images = await deleteVariantImage({
    variantId: req.validated.params.variantId,
    imageId: req.validated.params.imageId,
    sellerId: req.seller._id
  })

  return sendResponse(req, res, 200, 'Variant image deleted successfully', images)
})

export const addColorImageController = asyncHandler(async (req, res) => {
  const variants = await addColorImage({
    sellerId: req.seller._id,
    ...req.validated.body,
    file: req.file
  })

  return sendResponse(req, res, 201, 'Color image uploaded successfully', variants)
})

export const deleteColorImageController = asyncHandler(async (req, res) => {
  const variants = await deleteColorImage({
    sellerId: req.seller._id,
    ...req.validated.query
  })

  return sendResponse(req, res, 200, 'Color image deleted successfully', variants)
})
