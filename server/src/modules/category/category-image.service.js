import { ApiError } from "../../utils/ApiError.js";
import {
  deleteFromCloudinary,
  uploadToCloudinary,
} from "../upload/upload.service.js";
import Category from "./category.model.js";

const findCategoryByIdOrFail = async (categoryId) => {
  const category = await Category.findById(categoryId);

  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  return category;
};

/** Maps type "banner" | "main" to schema field names. */
const getImageFieldNames = (type) => {
  if (type === "banner") {
    return {
      urlField: "bannerImage",
      publicIdField: "bannerImagePublicId",
    };
  }

  return {
    urlField: "mainImage",
    publicIdField: "mainImagePublicId",
  };
};

/**
 * Uploads banner or main image; replaces previous Cloudinary file.
 */
export const uploadCategoryImage = async ({ categoryId, type, file }) => {
  const category = await findCategoryByIdOrFail(categoryId);
  const image = await uploadToCloudinary(file.buffer, "markethub/categories");
  const { urlField, publicIdField } = getImageFieldNames(type);
  const previousPublicId = category[publicIdField];

  category[urlField] = image.url;
  category[publicIdField] = image.publicId;

  await category.save();
  await deleteFromCloudinary(previousPublicId);

  return category;
};

/**
 * Clears banner or main image fields and deletes the Cloudinary file.
 */
export const deleteCategoryImage = async ({ categoryId, type }) => {
  const category = await findCategoryByIdOrFail(categoryId);
  const { urlField, publicIdField } = getImageFieldNames(type);
  const previousPublicId = category[publicIdField];

  category[urlField] = "";
  category[publicIdField] = "";

  await category.save();
  await deleteFromCloudinary(previousPublicId);

  return category;
};
