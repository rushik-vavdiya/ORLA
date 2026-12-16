import { IMAGE_FORMATS, isImageFile, MAX_IMAGE_MB } from './reviewForm.js'

// Returns a message when the image cannot be uploaded, otherwise ''
export const checkImageFile = file => {
  if (!isImageFile(file)) return `Use a ${IMAGE_FORMATS} image.`
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Each image must be ${MAX_IMAGE_MB} MB or smaller.`
  return ''
}
