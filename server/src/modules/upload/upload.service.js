import { Readable } from 'node:stream'
import cloudinary from '../../config/cloudinary.js'

// Uploads an image buffer to Cloudinary and returns its url and publicId
export const uploadToCloudinary = (buffer, folder) => {
  return new Promise((resolve, reject) => {
    const options = { folder, resource_type: 'image' }

    const uploadStream = cloudinary.uploader.upload_stream(
      options,
      (error, result) => {
        if (error) {
          return reject(error)
        }

        if (!result) {
          return reject(new Error('No result returned from Cloudinary'))
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id
        })
      }
    )

    Readable.from(buffer).pipe(uploadStream)
  })
}

// Deletes an image from Cloudinary (does nothing when there is no publicId)
export const deleteFromCloudinary = async publicId => {
  if (!publicId) return null

  return cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
}
