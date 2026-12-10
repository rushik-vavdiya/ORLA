
import Seller from "../modules/seller/seller.model.js";
import { ApiError } from "../utils/ApiError.js";

export const requireApprovedSeller = async (req, res, next) => {
  try {
    // authenticate middleware must run first
    if (!req.auth) {
      throw new ApiError(401, "Authentication required");
    }

    // Only users with the current seller role can continue
    if (req.auth.role !== "seller") {
      throw new ApiError(403, "Seller access required");
    }

    // Find the seller profile belonging to this user
    const seller = await Seller.findOne({
      user: req.auth.userId,
      approvalStatus: "approved",
    });

    if (!seller) {
      throw new ApiError(
        403,
        "Your seller account is not approved or is suspended"
      );
    }

    // Make seller information available to controllers
    req.seller = seller;

    next();
  } catch (error) {
    next(error);
  }
};
