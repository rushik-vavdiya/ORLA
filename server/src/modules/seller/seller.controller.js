
import { asyncHandler } from "../../utils/asyncHandler.js";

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
import { sendResponse } from "../../utils/sendResponse.js";

export const apply = asyncHandler(async (req, res) => {
  const seller = await applyForSeller({
    userId: req.auth.userId,
    ...req.validated.body,
  });

  sendResponse(req, res, 201, "Seller application submitted successfully", {
    seller,
  });
});

export const getMySellerProfile = asyncHandler(async (req, res) => {
  const seller = await getSellerByUserId(req.auth.userId);

  sendResponse(req, res, 200, "Seller profile retrieved successfully", { seller });
});

export const followSellerController = asyncHandler(async (req, res) => {
  const seller = await followSeller({
    sellerId: req.validated.params.sellerId,
    userId: req.auth.userId,
  });

  sendResponse(req, res, 200, "Store followed successfully", { seller });
});

export const unfollowSellerController = asyncHandler(async (req, res) => {
  const seller = await unfollowSeller({
    sellerId: req.validated.params.sellerId,
    userId: req.auth.userId,
  });

  sendResponse(req, res, 200, "Store unfollowed successfully", { seller });
});

export const getFollowedStoresController = asyncHandler(async (req, res) => {
  const stores = await getFollowedStores(req.auth.userId);

  sendResponse(req, res, 200, "Followed stores retrieved successfully", {
    stores,
  });
});

export const getPending = asyncHandler(async (req, res) => {
  const sellers = await getPendingSellers();

  sendResponse(req, res, 200, "Pending seller applications retrieved successfully", {
    results: sellers.length,
    sellers,
  });
});

export const getSellersController = asyncHandler(async (req, res) => {
  const result = await getSellers(req.validated.query);

  sendResponse(req, res, 200, "Sellers retrieved successfully", result);
});

export const getSellerByIdController = asyncHandler(async (req, res) => {
  const result = await getSellerById(req.validated.params.sellerId);

  sendResponse(req, res, 200, "Seller application retrieved successfully", result);
});

export const approve = asyncHandler(async (req, res) => {
  const seller = await approveSeller(req.validated.params.sellerId);

  sendResponse(req, res, 200, "Seller approved successfully", { seller });
});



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

export const getMySellerFollowersController = asyncHandler(async (req, res) => {
  const result = await getMySellerFollowers({
    sellerId: req.seller._id,
    ...req.validated.query
  });

  return sendResponse(req, res, 200, "Store followers fetched successfully", result);
});

export const getMySellerDashboardController = asyncHandler(async (req, res) => {
  const dashboard = await getMySellerDashboard(req.seller._id);

  return sendResponse(req, res, 200, "Seller dashboard fetched successfully", {
    ...dashboard,
    storeName: req.seller.storeName,
    storeSlug: req.seller.storeSlug,
  });
});




export const reject = asyncHandler(async (req, res) => {
  const seller = await rejectSeller(
    req.validated.params.sellerId,
    req.validated.body.reason
  );

  sendResponse(req, res, 200, "Seller application rejected", { seller });
});

export const suspend = asyncHandler(async (req, res) => {
  const seller = await suspendSeller(req.validated.params.sellerId);

  sendResponse(req, res, 200, "Seller suspended successfully", { seller });
});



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



export const updateSellerLogoController = asyncHandler(
  async (req, res) => {
    const result = await updateSellerLogo({
      sellerId: req.seller._id,
      file: req.file,
    });

    return sendResponse(req, res, 200, "Seller logo updated successfully", {
      logo: result.logo,
    });
  }
);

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