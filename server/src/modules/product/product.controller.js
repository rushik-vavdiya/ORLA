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

/** POST /products — approved seller creates a product */
export const createProductController = asyncHandler(async (req, res) => {
  const product = await createProduct({
    sellerId: req.seller._id,
    productData: req.validated.body,
  });

  return sendResponse(req, res, 201, "Product created successfully", product);
});

/** GET /products/all — public catalogue with filters */
export const getAllProductsController = asyncHandler(async (req, res) => {
  const result = await getAllProducts(req.validated.query);

  return sendResponse(req, res, 200, "Products fetched successfully", result);
});

/** GET /products/sellers */
export const getProductSellersController = asyncHandler(async (req, res) => {
  const sellers = await getProductSellers();

  return sendResponse(req, res, 200, "Sellers fetched successfully", sellers);
});

/** GET /products/featured-sellers */
export const getFeaturedSellerGroupsController = asyncHandler(
  async (req, res) => {
    const groups = await getFeaturedSellerGroups();

    return sendResponse(
      req,
      res,
      200,
      "Featured sellers fetched successfully",
      groups
    );
  }
);

/** GET /products/offers */
export const getFeaturedOffersController = asyncHandler(async (req, res) => {
  const offers = await getFeaturedOffers();

  return sendResponse(
    req,
    res,
    200,
    "Featured offers fetched successfully",
    offers
  );
});

/** GET /products/featured */
export const getFeaturedProductsController = asyncHandler(async (req, res) => {
  const products = await getFeaturedProducts();

  return sendResponse(
    req,
    res,
    200,
    "Featured products fetched successfully",
    products
  );
});

/** GET /products/best-sellers */
export const getBestSellersController = asyncHandler(async (req, res) => {
  const products = await getBestSellers();

  return sendResponse(
    req,
    res,
    200,
    "Best sellers fetched successfully",
    products
  );
});

/** GET /products/public/:slug */
export const getPublicProductBySlugController = asyncHandler(
  async (req, res) => {
    const product = await getPublicProductBySlug(req.validated.params.slug);

    return sendResponse(req, res, 200, "Product fetched successfully", product);
  }
);

/** GET /products — seller's own list */
export const getSellerProductsController = asyncHandler(async (req, res) => {
  const result = await getSellerProducts({
    sellerId: req.seller._id,
    ...req.validated.query,
  });

  return sendResponse(req, res, 200, "Products fetched successfully", result);
});

/** GET /products/:productId — seller's own product */
export const getSellerProductByIdController = asyncHandler(async (req, res) => {
  const product = await getSellerProductById({
    productId: req.validated.params.productId,
    sellerId: req.seller._id,
  });

  return sendResponse(req, res, 200, "Product fetched successfully", product);
});

/** PATCH /products/:productId */
export const updateProductController = asyncHandler(async (req, res) => {
  const product = await updateProduct({
    productId: req.validated.params.productId,
    sellerId: req.seller._id,
    updateData: req.validated.body,
  });

  return sendResponse(req, res, 200, "Product updated successfully", product);
});

/** PATCH /products/:productId/status */
export const changeProductStatusController = asyncHandler(async (req, res) => {
  const product = await changeProductStatus({
    productId: req.validated.params.productId,
    sellerId: req.seller._id,
    status: req.validated.body.status,
  });

  return sendResponse(
    req,
    res,
    200,
    `Product status changed to ${product.status}`,
    product
  );
});

/** POST /products/:productId/images */
export const addProductImageController = asyncHandler(async (req, res) => {
  const images = await addProductImage({
    productId: req.validated.params.productId,
    sellerId: req.seller._id,
    file: req.file,
    altText: req.validated.body.altText ?? "",
  });

  return sendResponse(
    req,
    res,
    201,
    "Product image uploaded successfully",
    images
  );
});
