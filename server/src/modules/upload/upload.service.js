import { Readable } from 'node:stream'
import cloudinary from '../../config/cloudinary.js'

// Uploads a file buffer to Cloudinary and returns its url and publicId.
// resourceType is 'image' (default) or 'video'.
export const uploadToCloudinary = (buffer, folder, resourceType = 'image') => {
  return new Promise((resolve, reject) => {
    const options = { folder, resource_type: resourceType }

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

// Deletes a file from Cloudinary (does nothing when there is no publicId)
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId) return null

  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
}
