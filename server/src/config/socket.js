import { Server } from "socket.io";
import { verifyAccessToken } from "../modules/auth/token.service.js";
import { env } from "./env.js";
import { logger } from "./logger.js";
import User from "../modules/user/user.model.js";
import DeliveryPartner from "../modules/delivery/delivery.model.js";

// Live Socket.IO server — created once when the HTTP server starts
let io = null;

/**
 * Normalizes a place name the same way delivery assignment does.
 * Example: "  Mumbai " → "mumbai"
 */
const cleanPlace = (value) => {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
};

/**
 * Room name for all delivery partners covering one city + state + country.
 */
export const areaRoom = (city, state, country) => {
  return `area:${cleanPlace(city)}|${cleanPlace(state)}|${cleanPlace(country)}`;
};

/**
 * Emits a live update to everyone in a room.
 * Event name must stay "live:update" (frontend listens for it).
 */
export const sendLive = (room, data) => {
  if (io) {
    io.to(room).emit("live:update", data);
  }
};

/**
 * Checks the access JWT from the browser and loads the user.
 * Gets: access token string
 * Returns: User document (role + status)
 */
const getUserFromToken = async (token) => {
  // Same check as the HTTP auth middleware (Auth starter token format)
  const decoded = verifyAccessToken(token);

  const user = await User.findById(decoded.sub).select("role status passwordChangedAt");

  if (!user || user.status !== "active") {
    throw new Error("Account is unavailable");
  }

  if (user.passwordChangedAt && Math.floor(user.passwordChangedAt / 1000) > decoded.iat) {
    throw new Error("Password was changed");
  }

  return user;
};

/**
 * City / state / country used when matching delivery jobs.
 */
const getPartnerArea = (partner) => {
  return {
    city: partner.city,
    state: partner.address?.state || partner.state,
    country: partner.address?.country || partner.country,
  };
};

/**
 * Puts a connected user into the Socket.IO rooms for their role.
 * - Every user → user:{id}
 * - Admin → admins
 * - Approved delivery partner → area:{city}|{state}|{country}
 */
const joinRoomsForUser = async (socket, user) => {
  socket.join(`user:${user._id}`);

  if (user.role === "admin") {
    socket.join("admins");
  }

  if (user.role !== "delivery") {
    return;
  }

  const partner = await DeliveryPartner.findOne({
    user: user._id,
    approvalStatus: "approved",
  }).lean();

  if (!partner) {
    return;
  }

  const area = getPartnerArea(partner);
  const hasFullArea =
    cleanPlace(area.city) &&
    cleanPlace(area.state) &&
    cleanPlace(area.country);

  if (hasFullArea) {
    socket.join(areaRoom(area.city, area.state, area.country));
  }
};

/**
 * Starts Socket.IO on the same HTTP server as Express.
 * Client sends access JWT in handshake.auth.token (see frontend socket setup).
 */
export const startSocketServer = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: [new URL(env.FRONTEND_URL).origin],
      credentials: true,
    },
  });

  // Step 1: authenticate the handshake token
  io.use(async (socket, next) => {
    try {
      socket.user = await getUserFromToken(socket.handshake.auth.token);
      next();
    } catch {
      next(new Error("Not signed in"));
    }
  });

  // Step 2: on connect, join role-based rooms
  io.on("connection", async (socket) => {
    try {
      await joinRoomsForUser(socket, socket.user);
    } catch (error) {
      logger.error(
        { err: error },
        "Live connection could not join its rooms"
      );
    }
  });
};
