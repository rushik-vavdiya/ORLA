import { Readable } from 'node:stream'
import { fileTypeFromBuffer } from 'file-type'
import cloudinary from '../../config/cloudinary.js'

// Browsers cannot show these, so Cloudinary saves them as JPG
const SAVE_AS_JPG = ['image/heic', 'image/heif', 'image/tiff', 'image/bmp']

// Wraps Cloudinary's callback upload in a Promise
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

// Uploads a file to Cloudinary and returns { url, publicId }
export const uploadToCloudinary = async (buffer, folder, resourceType = 'image') => {
  const detected = await fileTypeFromBuffer(buffer)
  const options = { folder: folder, resource_type: resourceType }

  if (SAVE_AS_JPG.includes(detected?.mime)) {
    options.format = 'jpg'
  }

  return uploadBufferToCloudinary(buffer, options)
}

// Deletes a file from Cloudinary when publicId is set
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId) {
    return null
  }

  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
}