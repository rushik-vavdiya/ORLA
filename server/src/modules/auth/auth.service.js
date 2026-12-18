import bcrypt from "bcryptjs";
import crypto from "crypto";
import mongoose from "mongoose";
import User from "../user/user.model.js";
import Session from "./session.model.js";
import { ApiError } from "../../utils/ApiError.js";
import verifyGoogleToken from "../../utils/googleAuth.js";
import { deliverEmail } from "../newsletter/newsletter.service.js";
import { renderEmail } from "../newsletter/email-template.render.js";
import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
} from "./token.service.js";

const PASSWORD_SALT_ROUNDS = 12;
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

/** 6-digit numeric OTP */
const createOtp = () => String(crypto.randomInt(100000, 1000000));

const hashOtp = (otp) =>
  crypto.createHash("sha256").update(String(otp)).digest("hex");

/**
 * Two browser tabs can refresh the same cookie within this window
 * without being treated as token theft. Outside it, reuse logs the user out everywhere.
 * RISK: do not change this value without understanding refresh rotation races.
 */
const REFRESH_REUSE_GRACE_MS = 30_000;

/**
 * Creates a Session row and returns the plain refresh token (for the cookie).
 */
const createSession = async (userId) => {
  const refreshToken = generateRefreshToken();

  const session = await Session.create({
    user: userId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpiry(),
  });

  return { refreshToken, sessionId: session._id };
};

/**
 * Safe user object for the client (no password, no internal fields).
 */
const formatUserForClient = (user) => {
  let avatar = null;

  if (user.profileImage && user.profileImage.url) {
    avatar = user.profileImage.url;
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar,
  };
};

/**
 * Loads the user, creates a new session, returns tokens + sessionId (for rotation link).
 */
const issueTokensForUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user || user.status !== "active") {
    throw new ApiError(401, "User account is unavailable");
  }

  const accessToken = generateAccessToken(user);
  const newSession = await createSession(user._id);

  return {
    accessToken,
    refreshToken: newSession.refreshToken,
    user: formatUserForClient(user),
    sessionId: newSession.sessionId,
  };
};

/**
 * Public login/refresh response shape (no internal sessionId).
 */
const toLoginOrRefreshPayload = (tokenBundle) => {
  return {
    accessToken: tokenBundle.accessToken,
    refreshToken: tokenBundle.refreshToken,
    user: tokenBundle.user,
  };
};

/** True when a revoked session is still inside the multi-tab grace window. */
const isWithinReuseGrace = (revokedAt) => {
  const millisecondsSinceRevoked =
    Date.now() - new Date(revokedAt).getTime();
  return millisecondsSinceRevoked <= REFRESH_REUSE_GRACE_MS;
};

/**
 * If the old session was rotated recently, mint a fresh pair (multi-tab safe).
 * Returns null when grace does not apply.
 */
const tryGracePeriodRefresh = async (session) => {
  if (!session || !session.revokedAt || !session.replacedBy) {
    return null;
  }

  if (!isWithinReuseGrace(session.revokedAt)) {
    return null;
  }

  const tokenBundle = await issueTokensForUser(session.user);
  return toLoginOrRefreshPayload(tokenBundle);
};

/** Revokes every active session for a user (forced logout everywhere). */
const revokeAllActiveSessionsForUser = async (userId) => {
  await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};

/**
 * Issues access + refresh after a successful password or Google login.
 */
const completeLoginForUser = async (user) => {
  const accessToken = generateAccessToken(user);
  const session = await createSession(user._id);

  return {
    accessToken,
    refreshToken: session.refreshToken,
    user: formatUserForClient(user),
  };
};

/**
 * Email + password login.
 * Gets: { email, password }
 * Returns: { accessToken, refreshToken, user }
 */
export const loginUser = async ({ email, password }) => {
  // Step 1: find user (password field is select:false by default)
  const user = await User.findByEmail(email).select("+password");

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Your account is not active");
  }

  // Google-only accounts have no password hash
  if (!user.password) {
    throw new ApiError(401, "Invalid email or password");
  }

  // Step 2: compare password
  const passwordMatches = await bcrypt.compare(password, user.password);

  if (!passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }

  // Step 3: create session + tokens
  return completeLoginForUser(user);
};

/**
 * Creates a new customer from a verified Google profile.
 * Never links Google to an existing email/password account automatically.
 */
const createGoogleUser = async (googleProfile) => {
  const emailUser = await User.findByEmail(googleProfile.email);

  if (emailUser) {
    throw new ApiError(
      409,
      "An account with this email already exists. Please sign in with your email and password"
    );
  }

  let name = googleProfile.name.trim().slice(0, 80);

  if (!name) {
    name = googleProfile.email.split("@")[0];
  }

  try {
    const user = await User.create({
      name,
      email: googleProfile.email,
      googleId: googleProfile.googleId,
    });

    return user;
  } catch (error) {
    // 11000 = duplicate key — two Google logins raced; reload by googleId
    if (error.code !== 11000) {
      throw error;
    }

    const user = await User.findOne({ googleId: googleProfile.googleId });

    if (!user) {
      throw new ApiError(409, "An account with this email already exists");
    }

    return user;
  }
};

/**
 * Login or register with a Google ID token.
 * Gets: { credential }
 * Returns: { accessToken, refreshToken, user }
 */
export const googleLoginUser = async ({ credential }) => {
  // Step 1: verify token with Google
  const googleProfile = await verifyGoogleToken(credential);

  // Step 2: find existing Google user or create one
  let user = await User.findOne({ googleId: googleProfile.googleId });

  if (!user) {
    user = await createGoogleUser(googleProfile);
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Your account is not active");
  }

  // Step 3: issue tokens
  return completeLoginForUser(user);
};

/**
 * Rotates the refresh token and returns a new access token.
 * Detects reuse outside the grace window and logs the user out everywhere.
 *
 * RISK: claim/revoke race + grace logic — keep behavior identical.
 */
export const refreshUserSession = async (refreshToken) => {
  const tokenHash = hashRefreshToken(refreshToken);

  // Step 1: find session by hash
  const oldSession = await Session.findOne({
    refreshTokenHash: tokenHash,
  }).select("+refreshTokenHash");

  if (!oldSession) {
    throw new ApiError(401, "Invalid refresh token");
  }

  // Step 2: already rotated (common with two open tabs)
  if (oldSession.revokedAt) {
    const graceResponse = await tryGracePeriodRefresh(oldSession);

    if (graceResponse) {
      return graceResponse;
    }

    await revokeAllActiveSessionsForUser(oldSession.user);
    throw new ApiError(
      401,
      "Refresh token reuse detected. Please log in again"
    );
  }

  if (oldSession.expiresAt <= new Date()) {
    throw new ApiError(401, "Refresh token has expired");
  }

  // Step 3: claim and revoke in one update so two requests cannot both succeed
  const claimedSession = await Session.findOneAndUpdate(
    {
      _id: oldSession._id,
      revokedAt: null,
      expiresAt: mongoose.trusted({ $gt: new Date() }),
    },
    { $set: { revokedAt: new Date() } },
    { new: false }
  );

  if (!claimedSession) {
    const sessionAfterRace = await Session.findById(oldSession._id).select(
      "revokedAt replacedBy user"
    );

    const graceResponse = await tryGracePeriodRefresh(sessionAfterRace);

    if (graceResponse) {
      return graceResponse;
    }

    throw new ApiError(401, "Refresh token is no longer valid");
  }

  // Step 4: issue new tokens and link old session → new session
  const tokenBundle = await issueTokensForUser(oldSession.user);

  await Session.findByIdAndUpdate(oldSession._id, {
    $set: { replacedBy: tokenBundle.sessionId },
  });

  return toLoginOrRefreshPayload(tokenBundle);
};

/**
 * Revokes the session for this refresh token (logout on this device).
 */
export const logoutUser = async (refreshToken) => {
  const tokenHash = hashRefreshToken(refreshToken);

  await Session.findOneAndUpdate(
    { refreshTokenHash: tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};

/**
 * Loads a user that can reset a password, or throws a clear error.
 */
const findPasswordResetUser = async (email) => {
  const user = await User.findByEmail(email).select(
    "+password +passwordResetOtp +passwordResetExpires"
  );

  if (!user) {
    throw new ApiError(404, "This email is not registered with ORLA");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Your account is not active");
  }

  if (!user.password) {
    throw new ApiError(
      400,
      "This account signs in with Google and has no password to reset"
    );
  }

  return user;
};

/**
 * Checks stored OTP hash + expiry. Throws when invalid or expired.
 */
const assertValidResetOtp = (user, otp) => {
  if (!user.passwordResetOtp || !user.passwordResetExpires) {
    throw new ApiError(400, "No password reset OTP was requested");
  }

  if (user.passwordResetExpires.getTime() < Date.now()) {
    throw new ApiError(400, "OTP has expired. Please request a new one");
  }

  if (user.passwordResetOtp !== hashOtp(otp)) {
    throw new ApiError(400, "Invalid OTP");
  }
};

/**
 * Step 1 — email exists in ORLA → send a 6-digit OTP.
 * Gets: { email }
 */
export const requestPasswordReset = async ({ email }) => {
  const user = await findPasswordResetUser(email);
  const otp = createOtp();

  user.passwordResetOtp = hashOtp(otp);
  user.passwordResetExpires = new Date(Date.now() + OTP_TTL_MS);
  await user.save({ validateModifiedOnly: true });

  const subject = "Your ORLA password reset code";
  const content = renderEmail({
    subject,
    heading: "Reset your password",
    message:
      "Use this one-time code to reset the password on your ORLA account. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email — your password will stay the same.",
    code: otp,
    footer:
      "You received this because a password reset was requested for your ORLA account.",
  });

  const result = await deliverEmail([user.email], {
    subject,
    ...content,
  });

  if (result.failed) {
    throw new ApiError(502, "Could not send the OTP email. Please try again");
  }

  return { email: user.email };
};

/**
 * Step 2 — confirm OTP before showing the new-password form.
 * Gets: { email, otp }
 */
export const verifyPasswordResetOtp = async ({ email, otp }) => {
  const user = await findPasswordResetUser(email);
  assertValidResetOtp(user, otp);
  return { email: user.email, verified: true };
};

/**
 * Step 3 — OTP matches → set new password and clear OTP + sessions.
 * Gets: { email, otp, password }
 */
export const resetPasswordWithOtp = async ({ email, otp, password }) => {
  const user = await findPasswordResetUser(email);
  assertValidResetOtp(user, otp);

  user.password = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS);
  user.passwordResetOtp = null;
  user.passwordResetExpires = null;
  await user.save({ validateModifiedOnly: true });

  await revokeAllActiveSessionsForUser(user._id);

  return { email: user.email };
};
