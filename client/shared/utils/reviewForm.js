// Review photos and video: shared limits and the FormData the server expects.
export const MAX_REVIEW_IMAGES = 4
const MAX_REVIEW_VIDEOS = 1
export const MAX_IMAGE_MB = 5
export const MAX_VIDEO_MB = 50

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp'
export const VIDEO_ACCEPT = 'video/mp4,video/webm,video/quicktime'

// media = { files: File[], removed: string[] (public ids of saved files to delete) }
export const emptyMedia = { files: [], removed: [] }

export const isVideoFile = file => file.type.startsWith('video/')

// Returns a message when the file cannot be used, otherwise ''
export const checkReviewFile = (file, current) => {
  const video = isVideoFile(file)

  if (video) {
    if (!VIDEO_ACCEPT.split(',').includes(file.type)) return 'Videos must be MP4, WEBM or MOV.'
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) return `Videos must be under ${MAX_VIDEO_MB} MB.`
    if (current.videos >= MAX_REVIEW_VIDEOS) return 'You can add one video.'
    return ''
  }

  if (!IMAGE_ACCEPT.split(',').includes(file.type)) return 'Photos must be JPEG, PNG or WEBP.'
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Photos must be under ${MAX_IMAGE_MB} MB.`
  if (current.images >= MAX_REVIEW_IMAGES) return `You can add up to ${MAX_REVIEW_IMAGES} photos.`
  return ''
}

// fields: { rating: 5, message: '...' }, only defined values are sent
export const buildReviewFormData = (fields, media = emptyMedia) => {
  const formData = new FormData()

  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null) formData.append(key, value)
  })

  media.files.forEach(file => {
    formData.append(isVideoFile(file) ? 'video' : 'images', file)
  })

  if (media.removed.length) formData.append('removeMedia', JSON.stringify(media.removed))

  return formData
}
