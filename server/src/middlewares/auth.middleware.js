// Copied from the Auth starter (middlewares/auth.middleware.js).
// ORLA's routes use the names `authenticate` / `authorizeRoles` and read
// req.auth = { userId, role }, so both names and req.auth are kept.
import { ApiError } from "../utils/ApiError.js";
import { verifyAccessToken } from "../modules/auth/token.service.js";
import User from "../modules/user/user.model.js";

// Checks "Authorization: Bearer <accessToken>" and puts the user on req.user
// (and req.auth). code TOKEN_EXPIRED tells the frontend to refresh and try again.
export const protect = async (req, res, next) => {
  try {
    const header = req.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new ApiError(401, "Please log in", { code: "NO_TOKEN" });

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (error) {
      const expired = error.name === "TokenExpiredError";
      throw new ApiError(401, expired ? "Token expired" : "Invalid token", {
        code: expired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
      });
    }

    const user = await User.findById(payload.sub);
    if (!user || user.status !== "active") {
      throw new ApiError(401, "Please log in", { code: "INVALID_TOKEN" });
    }

    // A token made before the last password change is no longer valid
    if (user.passwordChangedAt && Math.floor(user.passwordChangedAt / 1000) > payload.iat) {
      throw new ApiError(401, "Password was changed. Please log in again.", {
        code: "INVALID_TOKEN",
      });
    }

    req.user = user;
    req.auth = { userId: user._id.toString(), role: user.role };
    next();
  } catch (error) {
    next(error);
  }
};

// Use after protect: allowRoles("admin") or allowRoles("seller", "admin")
export const allowRoles =
  (...roles) =>
  (req, res, next) => {
    if (!req.auth) {
      return next(new ApiError(401, "Please log in", { code: "NO_TOKEN" }));
    }
    if (!roles.includes(req.auth.role)) {
      return next(new ApiError(403, "You do not have permission to do this", { code: "FORBIDDEN" }));
    }
    next();
  };

// ORLA names (used by every module's routes)
export const authenticate = protect;
export const authorizeRoles = allowRoles;
