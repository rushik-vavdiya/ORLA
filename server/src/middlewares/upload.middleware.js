import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'
import { fileTypeFromBuffer } from "file-type";

const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

const storage = multer.memoryStorage()

const fileFilter = (req, file, cb) => {
  if (!allowedMimeTypes.includes(file.mimetype)) {
    return cb(new ApiError(
      400,
      'Invalid file type. Only JPEG, PNG, GIF, and WEBP are allowed.'
    ))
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

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (
      !detectedType ||
      !allowedTypes.includes(detectedType.mime)
    ) {
      throw new ApiError(400, "Invalid image file");
    }

    req.file.detectedMimeType = detectedType.mime;

    next();
  } catch (error) {
    next(error);
  }
};