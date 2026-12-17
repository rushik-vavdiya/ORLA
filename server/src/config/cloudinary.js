import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";

/**
 * Configured Cloudinary client for image/video uploads.
 * Used by upload services (product, category, profile, review media).
 */
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

export default cloudinary;
