import { ApiError } from '../../utils/ApiError.js'
import { deleteFromCloudinary, uploadToCloudinary } from './upload.service.js'

const MAX_REVIEW_IMAGES = 4
const MAX_REVIEW_VIDEOS = 1

const getResourceType = kind => {
  if (kind === 'video') {
    return 'video'
  }

  return 'image'
}

// Puts the photos and video of a request into one list: [{ file, kind }]
export const getReviewFiles = req => {
  const files = []

  if (req.files && req.files.images) {
    for (const file of req.files.images) {
      files.push({ file: file, kind: 'image' })
    }
  }

  if (req.files && req.files.video) {
    for (const file of req.files.video) {
      files.push({ file: file, kind: 'video' })
    }
  }

  return files
}

// Stops a review from having too many photos or videos
export const assertMediaLimits = items => {
  let images = 0
  let videos = 0

  for (const item of items) {
    if (item.kind === 'image') images = images + 1
    if (item.kind === 'video') videos = videos + 1
  }

  if (images > MAX_REVIEW_IMAGES) {
    throw new ApiError(400, `You can add up to ${MAX_REVIEW_IMAGES} photos`)
  }

  if (videos > MAX_REVIEW_VIDEOS) {
    throw new ApiError(400, `You can add ${MAX_REVIEW_VIDEOS} video`)
  }
}

// Deletes the files from Cloudinary. A failed delete is ignored.
export const deleteReviewMedia = async (items = []) => {
  for (const item of items) {
    try {
      await deleteFromCloudinary(item.publicId, getResourceType(item.kind))
    } catch {
      // Ignore: the review must not fail because of this
    }
  }
}

// Uploads the files and returns [{ kind, url, publicId }]
export const uploadReviewFiles = async (files, folder) => {
  const uploaded = []

  try {
    for (const { file, kind } of files) {
      const result = await uploadToCloudinary(file.buffer, folder, getResourceType(kind))

      uploaded.push({ kind: kind, url: result.url, publicId: result.publicId })
    }
  } catch (error) {
    // One upload failed, so remove the files already uploaded
    await deleteReviewMedia(uploaded)
    throw error
  }

  return uploaded
}
