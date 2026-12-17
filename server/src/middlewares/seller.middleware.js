import Seller from "../modules/seller/seller.model.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Requires an authenticated user with role "seller"
 * and an approved Seller profile.
 * On success sets: req.seller = Seller document
 * Must run after authenticate.
 */
export const requireApprovedSeller = async (req, res, next) => {
  try {
    if (!req.auth) {
      throw new ApiError(401, "Authentication required");
    }

    if (req.auth.role !== "seller") {
      throw new ApiError(403, "Seller access required");
    }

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

    req.seller = seller;
    next();
  } catch (error) {
    next(error);
  }
};
