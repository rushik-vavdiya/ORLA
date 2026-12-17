import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import {
  applyForSeller,
  getSellerByUserId,
  getPendingSellers,
  getSellers,
  getSellerById,
  approveSeller,
  rejectSeller,
  suspendSeller,
  getSellerDashboardStats,
  getMySellerDashboard,
  getMySellerFollowers,
  updateSellerLogo,
  updateSellerProfileImage,
  followSeller,
  unfollowSeller,
  getFollowedStores,
} from "./seller.service.js";

/** POST /sellers/apply */
export const apply = asyncHandler(async (req, res) => {
  const seller = await applyForSeller({
    userId: req.auth.userId,
    ...req.validated.body,
  });

  sendResponse(req, res, 201, "Seller application submitted successfully", {
    seller,
  });
});

/** GET /sellers/me */
export const getMySellerProfile = asyncHandler(async (req, res) => {
  const seller = await getSellerByUserId(req.auth.userId);

  sendResponse(req, res, 200, "Seller profile retrieved successfully", {
    seller,
  });
});

/** POST /sellers/:sellerId/follow */
export const followSellerController = asyncHandler(async (req, res) => {
  const seller = await followSeller({
    sellerId: req.validated.params.sellerId,
    userId: req.auth.userId,
  });

  sendResponse(req, res, 200, "Store followed successfully", { seller });
});

/** DELETE /sellers/:sellerId/follow */
export const unfollowSellerController = asyncHandler(async (req, res) => {
  const seller = await unfollowSeller({
    sellerId: req.validated.params.sellerId,
    userId: req.auth.userId,
  });

  sendResponse(req, res, 200, "Store unfollowed successfully", { seller });
});

/** GET /sellers/following */
export const getFollowedStoresController = asyncHandler(async (req, res) => {
  const stores = await getFollowedStores(req.auth.userId);

  sendResponse(req, res, 200, "Followed stores retrieved successfully", {
    stores,
  });
});

/** GET /sellers/admin/pending */
export const getPending = asyncHandler(async (req, res) => {
  const sellers = await getPendingSellers();

  sendResponse(
    req,
    res,
    200,
    "Pending seller applications retrieved successfully",
    {
      results: sellers.length,
      sellers,
    }
  );
});

/** GET /sellers/admin */
export const getSellersController = asyncHandler(async (req, res) => {
  const result = await getSellers(req.validated.query);

  sendResponse(req, res, 200, "Sellers retrieved successfully", result);
});

/** GET /sellers/admin/:sellerId */
export const getSellerByIdController = asyncHandler(async (req, res) => {
  const result = await getSellerById(req.validated.params.sellerId);

  sendResponse(
    req,
    res,
    200,
    "Seller application retrieved successfully",
    result
  );
});

/** PATCH /sellers/admin/:sellerId/approve */
export const approve = asyncHandler(async (req, res) => {
  const seller = await approveSeller(req.validated.params.sellerId);

  sendResponse(req, res, 200, "Seller approved successfully", { seller });
});

/** GET /sellers/workspace — requires approved seller middleware */
export const getSellerWorkspace = asyncHandler(async (req, res) => {
  sendResponse(req, res, 200, "Seller workspace access granted", {
    seller: {
      id: req.seller._id,
      storeName: req.seller.storeName,
      storeSlug: req.seller.storeSlug,
      sellerType: req.seller.sellerType,
      storeAddress: req.seller.storeAddress,
      approvalStatus: req.seller.approvalStatus,
      profileImage: req.seller.profileImage,
    },
  });
});

/** GET /sellers/followers */
export const getMySellerFollowersController = asyncHandler(async (req, res) => {
  const result = await getMySellerFollowers({
    sellerId: req.seller._id,
    ...req.validated.query,
  });

  return sendResponse(
    req,
    res,
    200,
    "Store followers fetched successfully",
    result
  );
});

/** GET /sellers/dashboard */
export const getMySellerDashboardController = asyncHandler(async (req, res) => {
  const dashboard = await getMySellerDashboard(req.seller._id);

  return sendResponse(req, res, 200, "Seller dashboard fetched successfully", {
    ...dashboard,
    storeName: req.seller.storeName,
    storeSlug: req.seller.storeSlug,
  });
});

/** PATCH /sellers/admin/:sellerId/reject */
export const reject = asyncHandler(async (req, res) => {
  const seller = await rejectSeller(
    req.validated.params.sellerId,
    req.validated.body.reason
  );

  sendResponse(req, res, 200, "Seller application rejected", { seller });
});

/** PATCH /sellers/admin/:sellerId/suspend */
export const suspend = asyncHandler(async (req, res) => {
  const seller = await suspendSeller(req.validated.params.sellerId);

  sendResponse(req, res, 200, "Seller suspended successfully", { seller });
});

/** GET /sellers/admin/dashboard */
export const getSellerDashboardStatsController = asyncHandler(
  async (req, res) => {
    const result = await getSellerDashboardStats();

    return sendResponse(
      req,
      res,
      200,
      "Seller dashboard statistics fetched successfully",
      result
    );
  }
);

/** PATCH /sellers/logo — multipart field "logo" */
export const updateSellerLogoController = asyncHandler(async (req, res) => {
  const result = await updateSellerLogo({
    sellerId: req.seller._id,
    file: req.file,
  });

  return sendResponse(req, res, 200, "Seller logo updated successfully", {
    logo: result.logo,
  });
});

/** PATCH /sellers/profile-image — multipart field "profileImage" */
export const updateSellerProfileImageController = asyncHandler(
  async (req, res) => {
    const seller = await updateSellerProfileImage({
      sellerId: req.seller._id,
      file: req.file,
    });

    return sendResponse(
      req,
      res,
      200,
      "Seller profile image updated successfully",
      { profileImage: seller.profileImage }
    );
  }
);
