import DeliveryPartner from "../modules/delivery/delivery.model.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Requires an authenticated user with role "delivery"
 * and an approved DeliveryPartner profile.
 * On success sets: req.deliveryPartner = DeliveryPartner document
 * Must run after authenticate.
 */
export const requireApprovedDelivery = async (req, res, next) => {
  try {
    if (!req.auth) {
      throw new ApiError(401, "Authentication required");
    }

    if (req.auth.role !== "delivery") {
      throw new ApiError(403, "Delivery access required");
    }

    const partner = await DeliveryPartner.findOne({
      user: req.auth.userId,
      approvalStatus: "approved",
    });

    if (!partner) {
      throw new ApiError(
        403,
        "Your delivery account is not approved or is suspended"
      );
    }

    req.deliveryPartner = partner;
    next();
  } catch (error) {
    next(error);
  }
};
