import { ApiError } from '../../utils/ApiError.js'
import { deleteFromCloudinary, uploadToCloudinary } from './upload.service.js'

const MAX_REVIEW_IMAGES = 4
const MAX_REVIEW_VIDEOS = 1

const resourceTypeOf = kind => (kind === 'video' ? 'video' : 'image')

// Files sent with a review request: [{ file, kind }]
export const getReviewFiles = req => [
  ...(req.files?.images || []).map(file => ({ file, kind: 'image' })),
  ...(req.files?.video || []).map(file => ({ file, kind: 'video' }))
]

// Checks the review will not end up with too many photos or videos
export const assertMediaLimits = items => {
  const images = items.filter(item => item.kind === 'image').length
  const videos = items.filter(item => item.kind === 'video').length

  if (images > MAX_REVIEW_IMAGES) {
    throw new ApiError(400, `You can add up to ${MAX_REVIEW_IMAGES} photos`)
  }

  if (videos > MAX_REVIEW_VIDEOS) {
    throw new ApiError(400, `You can add ${MAX_REVIEW_VIDEOS} video`)
  }
}

// Removes files from Cloudinary. A failure is ignored so the review is never blocked by it.
export const deleteReviewMedia = async (items = []) => {
  await Promise.allSettled(
    items.map(item => deleteFromCloudinary(item.publicId, resourceTypeOf(item.kind)))
  )
}

// Uploads the files and returns [{ kind, url, publicId }].
// If one upload fails, the ones already uploaded are removed again.
export const uploadReviewFiles = async (files, folder) => {
  const uploaded = []

  try {
    for (const { file, kind } of files) {
      const result = await uploadToCloudinary(file.buffer, folder, resourceTypeOf(kind))
      uploaded.push({ kind, ...result })
    }
  } catch (error) {
    await deleteReviewMedia(uploaded)
    throw error
  }

  return uploaded
}
