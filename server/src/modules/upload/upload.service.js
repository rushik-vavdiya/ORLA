import { Readable } from 'node:stream'
import { fileTypeFromBuffer } from 'file-type'
import cloudinary from '../../config/cloudinary.js'

/**
 * Shared Cloudinary helpers.
 * Other modules pass a file buffer + folder name; this file talks to Cloudinary.
 */

// Some phone photo formats are converted to JPG so browsers can show them
const SAVE_AS_JPG = ['image/heic', 'image/heif', 'image/tiff', 'image/bmp']

const uploadBufferToCloudinary = (buffer, options) => {
  return new Promise((resolve, reject) => {
    const onFinish = (error, result) => {
      if (error) {
        reject(error)
        return
      }

      if (!result) {
        reject(new Error('No result returned from Cloudinary'))
        return
      }

      resolve({ url: result.secure_url, publicId: result.public_id })
    }

    const uploadStream = cloudinary.uploader.upload_stream(options, onFinish)
    Readable.from(buffer).pipe(uploadStream)
  })
}

/** Upload buffer → Cloudinary folder. resourceType is usually "image" or "video". */
export const uploadToCloudinary = async (buffer, folder, resourceType = 'image') => {
  const detected = await fileTypeFromBuffer(buffer)
  const options = { folder, resource_type: resourceType }

  if (SAVE_AS_JPG.includes(detected?.mime)) {
    options.format = 'jpg'
  }

  return uploadBufferToCloudinary(buffer, options)
}

/** Remove a file from Cloudinary when you still have its publicId */
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId) {
    return null
  }

  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
}