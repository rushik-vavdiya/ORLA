import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'
import { fileTypeFromBuffer } from "file-type";

// Image formats that can be uploaded. SVG is left out: it can contain scripts.
const IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/heic',
  'image/heif',
  'image/bmp',
  'image/tiff'
]
const INVALID_IMAGE = 'Invalid image. Use JPG, PNG, WEBP, GIF, AVIF, HEIC, BMP or TIFF.'

// Some computers send no type for AVIF and HEIC files. These are let in here
// and checked by their content afterwards.
const mayBeImage = file =>
  IMAGE_TYPES.includes(file.mimetype) || file.mimetype === 'application/octet-stream'

const storage = multer.memoryStorage()

const fileFilter = (req, file, cb) => {
  if (!mayBeImage(file)) {
    return cb(new ApiError(400, INVALID_IMAGE))
  }
  cb(null, true)
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
})



export const validateImageFile = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, "Image file is required");
    }

    const detectedType = await fileTypeFromBuffer(req.file.buffer);

    if (
      !detectedType ||
      !IMAGE_TYPES.includes(detectedType.mime)
    ) {
      throw new ApiError(400, INVALID_IMAGE);
    }

    req.file.detectedMimeType = detectedType.mime;

    next();
  } catch (error) {
    next(error);
  }
};


// ---------- Review photos and video ----------

const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
const MAX_REVIEW_IMAGE_SIZE = 5 * 1024 * 1024
const MAX_REVIEW_VIDEO_SIZE = 50 * 1024 * 1024

// Up to 4 photos (field "images") and 1 video (field "video"), kept in memory
export const uploadReviewMedia = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = file.fieldname === 'video'
      ? VIDEO_TYPES.includes(file.mimetype)
      : mayBeImage(file)

    if (!allowed) {
      return cb(new ApiError(
        400,
        file.fieldname === 'video'
          ? 'Invalid video type. Only MP4, WEBM and MOV are allowed.'
          : INVALID_IMAGE
      ))
    }

    cb(null, true)
  },
  limits: { fileSize: MAX_REVIEW_VIDEO_SIZE, files: 5 }
}).fields([
  { name: 'images', maxCount: 4 },
  { name: 'video', maxCount: 1 }
])

// Checks the real file type (not just the name) and the size of each file
export const validateReviewMedia = async (req, res, next) => {
  try {
    const files = [
      ...(req.files?.images || []).map(file => ({ file, allowed: IMAGE_TYPES, max: MAX_REVIEW_IMAGE_SIZE, label: 'Photos' })),
      ...(req.files?.video || []).map(file => ({ file, allowed: VIDEO_TYPES, max: MAX_REVIEW_VIDEO_SIZE, label: 'Videos' }))
    ]

    for (const { file, allowed, max, label } of files) {
      if (file.size > max) {
        throw new ApiError(400, `${label} must be under ${max / 1024 / 1024} MB`)
      }

      const detected = await fileTypeFromBuffer(file.buffer)

      if (!detected || !allowed.includes(detected.mime)) {
        throw new ApiError(400, `${file.originalname} is not a valid ${label.toLowerCase().slice(0, -1)} file`)
      }
    }

    next()
  } catch (error) {
    next(error)
  }
}
