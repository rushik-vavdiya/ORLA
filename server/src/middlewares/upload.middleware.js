import multer from "multer";
import { fileTypeFromBuffer } from "file-type";
import { ApiError } from "../utils/ApiError.js";

// Image formats allowed for upload. SVG is excluded (can contain scripts).
const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/heic",
  "image/heif",
  "image/bmp",
  "image/tiff",
];

const INVALID_IMAGE_MESSAGE =
  "Invalid image. Use JPG, PNG, WEBP, GIF, AVIF, HEIC, BMP or TIFF.";

const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_REVIEW_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_REVIEW_VIDEO_SIZE = 50 * 1024 * 1024; // 50 MB
const MAX_SINGLE_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

/**
 * Some OS send application/octet-stream for AVIF/HEIC.
 * Those are accepted here and checked by file content later.
 */
const mayBeImage = (file) => {
  return (
    IMAGE_TYPES.includes(file.mimetype) ||
    file.mimetype === "application/octet-stream"
  );
};

const memoryStorage = multer.memoryStorage();

const imageFileFilter = (req, file, cb) => {
  if (!mayBeImage(file)) {
    return cb(new ApiError(400, INVALID_IMAGE_MESSAGE));
  }
  cb(null, true);
};

/**
 * Multer for a single product/profile/category image (field name set by the route).
 */
export const upload = multer({
  storage: memoryStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: MAX_SINGLE_IMAGE_SIZE,
    files: 1,
  },
});

/**
 * Checks the real file type from the buffer (not only the Content-Type header).
 * Sets req.file.detectedMimeType on success.
 */
export const validateImageFile = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, "Image file is required");
    }

    const detectedType = await fileTypeFromBuffer(req.file.buffer);

    if (!detectedType || !IMAGE_TYPES.includes(detectedType.mime)) {
      throw new ApiError(400, INVALID_IMAGE_MESSAGE);
    }

    req.file.detectedMimeType = detectedType.mime;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Review media: up to 4 photos (field "images") and 1 video (field "video").
 */
export const uploadReviewMedia = multer({
  storage: memoryStorage,
  fileFilter: (req, file, cb) => {
    const isVideoField = file.fieldname === "video";
    const isAllowed = isVideoField
      ? VIDEO_TYPES.includes(file.mimetype)
      : mayBeImage(file);

    if (!isAllowed) {
      const message = isVideoField
        ? "Invalid video type. Only MP4, WEBM and MOV are allowed."
        : INVALID_IMAGE_MESSAGE;
      return cb(new ApiError(400, message));
    }

    cb(null, true);
  },
  limits: {
    fileSize: MAX_REVIEW_VIDEO_SIZE,
    files: 5,
  },
}).fields([
  { name: "images", maxCount: 4 },
  { name: "video", maxCount: 1 },
]);

/**
 * Validates real MIME type and size for each review media file.
 */
export const validateReviewMedia = async (req, res, next) => {
  try {
    const imageFiles = (req.files?.images || []).map((file) => ({
      file,
      allowedTypes: IMAGE_TYPES,
      maxBytes: MAX_REVIEW_IMAGE_SIZE,
      label: "Photos",
    }));

    const videoFiles = (req.files?.video || []).map((file) => ({
      file,
      allowedTypes: VIDEO_TYPES,
      maxBytes: MAX_REVIEW_VIDEO_SIZE,
      label: "Videos",
    }));

    const allFiles = [...imageFiles, ...videoFiles];

    for (const { file, allowedTypes, maxBytes, label } of allFiles) {
      if (file.size > maxBytes) {
        throw new ApiError(
          400,
          `${label} must be under ${maxBytes / 1024 / 1024} MB`
        );
      }

      const detected = await fileTypeFromBuffer(file.buffer);

      if (!detected || !allowedTypes.includes(detected.mime)) {
        const singularLabel = label.toLowerCase().slice(0, -1);
        throw new ApiError(
          400,
          `${file.originalname} is not a valid ${singularLabel} file`
        );
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};
