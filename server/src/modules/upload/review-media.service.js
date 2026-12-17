import { ApiError } from '../../utils/ApiError.js'
import { deleteFromCloudinary, uploadToCloudinary } from './upload.service.js'

/**
 * Photos and video on seller/product reviews (multer puts files on req.files).
 */

const MAX_REVIEW_IMAGES = 4
const MAX_REVIEW_VIDEOS = 1

const cloudinaryResourceType = kind => (kind === 'video' ? 'video' : 'image')

const countByKind = items => {
  let imageCount = 0
  let videoCount = 0

  for (const item of items) {
    if (item.kind === 'image') imageCount += 1
    if (item.kind === 'video') videoCount += 1
  }

  return { imageCount, videoCount }
}

/** Reads multer fields images[] and video[] into one list for upload */
export const getReviewFiles = req => {
  const files = []

  for (const file of req.files?.images || []) {
    files.push({ file, kind: 'image' })
  }

  for (const file of req.files?.video || []) {
    files.push({ file, kind: 'video' })
  }

  return files
}

export const assertMediaLimits = items => {
  const { imageCount, videoCount } = countByKind(items)

  if (imageCount > MAX_REVIEW_IMAGES) {
    throw new ApiError(400, `You can add up to ${MAX_REVIEW_IMAGES} photos`)
  }

  if (videoCount > MAX_REVIEW_VIDEOS) {
    throw new ApiError(400, `You can add ${MAX_REVIEW_VIDEOS} video`)
  }
}

/** Best-effort cleanup if a review is deleted or an upload batch fails midway */
export const deleteReviewMedia = async (items = []) => {
  for (const item of items) {
    try {
      await deleteFromCloudinary(item.publicId, cloudinaryResourceType(item.kind))
    } catch {
      // Do not block the main request because Cloudinary delete failed
    }
  }
}

/** Upload all review files; rolls back partial uploads on error */
export const uploadReviewFiles = async (files, folder) => {
  const uploaded = []

  try {
    for (const { file, kind } of files) {
      const result = await uploadToCloudinary(
        file.buffer,
        folder,
        cloudinaryResourceType(kind)
      )

      uploaded.push({ kind, url: result.url, publicId: result.publicId })
    }
  } catch (error) {
    await deleteReviewMedia(uploaded)
    throw error
  }

  return uploaded
}