import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";

import {
  createProduct,
  getAllProducts,
  getProductSellers,
  getFeaturedSellerGroups,
  getFeaturedOffers,
  getFeaturedProducts,
  getBestSellers,
  getPublicProductBySlug,
  getSellerProducts,
  getSellerProductById,
  updateProduct,
  changeProductStatus,
} from "./product.service.js";
import { addProductImage } from "./product-image.service.js";

export const createProductController = asyncHandler(
  async (req, res) => {
    const product = await createProduct({
      sellerId: req.seller._id,
      productData: req.validated.body,
    });

    return sendResponse(req, res, 201, "Product created successfully", product);
  }
);

export const getAllProductsController = asyncHandler(
  async (req, res) => {
    const result = await getAllProducts(req.validated.query);

    return sendResponse(req, res, 200, "Products fetched successfully", result);
  }
);

export const getProductSellersController = asyncHandler(
  async (req, res) => {
    const sellers = await getProductSellers();

    return sendResponse(req, res, 200, "Sellers fetched successfully", sellers);
  }
);

export const getFeaturedSellerGroupsController = asyncHandler(
  async (req, res) => {
    const groups = await getFeaturedSellerGroups();

    return sendResponse(req, res, 200, "Featured sellers fetched successfully", groups);
  }
);

export const getFeaturedOffersController = asyncHandler(
  async (req, res) => {
    const offers = await getFeaturedOffers();

    return sendResponse(req, res, 200, "Featured offers fetched successfully", offers);
  }
);

export const getFeaturedProductsController = asyncHandler(
  async (req, res) => {
    const products = await getFeaturedProducts();

    return sendResponse(req, res, 200, "Featured products fetched successfully", products);
  }
);

export const getPublicProductBySlugController = asyncHandler(
  async (req, res) => {
    const product = await getPublicProductBySlug(req.validated.params.slug);

    return sendResponse(req, res, 200, "Product fetched successfully", product);
  }
);

export const getSellerProductsController = asyncHandler(
  async (req, res) => {
    const result = await getSellerProducts({
      sellerId: req.seller._id,
      ...req.validated.query,
    });

    return sendResponse(req, res, 200, "Products fetched successfully", result);
  }
);

export const getSellerProductByIdController = asyncHandler(
  async (req, res) => {
    const product = await getSellerProductById({
      productId: req.validated.params.productId,
      sellerId: req.seller._id,
    });

    return sendResponse(req, res, 200, "Product fetched successfully", product);
  }
);

export const updateProductController = asyncHandler(
  async (req, res) => {
    const product = await updateProduct({
      productId: req.validated.params.productId,
      sellerId: req.seller._id,
      updateData: req.validated.body,
    });

    return sendResponse(req, res, 200, "Product updated successfully", product);
  }
);

export const archiveProductController = asyncHandler(
  async (req, res) => {
    const product = await changeProductStatus({
      productId: req.validated.params.productId,
      sellerId: req.seller._id,
      status: "archived",
    });

    return sendResponse(req, res, 200, "Product archived successfully", product);
  }
);

export const publishProductController = asyncHandler(
  async (req, res) => {
    const product = await changeProductStatus({
      productId: req.validated.params.productId,
      sellerId: req.seller._id,
      status: "active",
    });

    return sendResponse(req, res, 200, "Product published successfully", product);
  }
);

export const addProductImageController = asyncHandler(
  async (req, res) => {
    const images = await addProductImage({
      productId: req.validated.params.productId,
      sellerId: req.seller._id,
      file: req.file,
      altText: req.validated.body.altText ?? "",
    });

    return sendResponse(req, res, 201, "Product image uploaded successfully", images);
  }
);
export const getBestSellersController = asyncHandler(async (req, res) => {
  const products = await getBestSellers();

  return sendResponse(req, res, 200, "Best sellers fetched successfully", products);
});
