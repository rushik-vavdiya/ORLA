import { ApiError } from '../../utils/ApiError.js'
import { deleteFromCloudinary, uploadToCloudinary } from './upload.service.js'

const MAX_REVIEW_IMAGES = 4
const MAX_REVIEW_VIDEOS = 1

// Maps review media kind to Cloudinary resource_type
const getCloudinaryResourceType = kind => {
  if (kind === 'video') {
    return 'video'
  }

  return 'image'
}

// Counts images and videos in a mixed list of uploads or saved media
const countMediaByKind = items => {
  let imageCount = 0
  let videoCount = 0

  for (const item of items) {
    if (item.kind === 'image') {
      imageCount += 1
    }

    if (item.kind === 'video') {
      videoCount += 1
    }
  }

  return { imageCount, videoCount }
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
  const { imageCount, videoCount } = countMediaByKind(items)

  if (imageCount > MAX_REVIEW_IMAGES) {
    throw new ApiError(400, `You can add up to ${MAX_REVIEW_IMAGES} photos`)
  }

  if (videoCount > MAX_REVIEW_VIDEOS) {
    throw new ApiError(400, `You can add ${MAX_REVIEW_VIDEOS} video`)
  }
}

// Deletes the files from Cloudinary; a failed delete is ignored
export const deleteReviewMedia = async (items = []) => {
  for (const item of items) {
    try {
      await deleteFromCloudinary(item.publicId, getCloudinaryResourceType(item.kind))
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
      const result = await uploadToCloudinary(
        file.buffer,
        folder,
        getCloudinaryResourceType(kind)
      )

      uploaded.push({ kind: kind, url: result.url, publicId: result.publicId })
    }
  } catch (error) {
    await deleteReviewMedia(uploaded)
    throw error
  }

  return uploaded
}