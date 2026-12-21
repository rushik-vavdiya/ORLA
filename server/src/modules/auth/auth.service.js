// Copied from the Auth starter (modules/auth/auth.service.js) and adapted to
// ORLA's User model: `status` instead of isActive, `profileImage` instead of
// avatar, and passwords hashed here (ORLA's User model has no pre-save hook).
import bcrypt from "bcryptjs";
import { ApiError } from "../../utils/ApiError.js";
import { sendMail } from "../../config/mailer.js";
import { uploadToCloudinary } from "../upload/upload.service.js";
import User from "../user/user.model.js";
import { Session } from "./session.model.js";
import { OTP_PURPOSE } from "./otp.model.js";
import { createOtp, verifyOtp } from "./otp.service.js";
import { verifyEmailMail, resetPasswordMail } from "./auth.emails.js";
import {
  signAccessToken,
  createSession,
  rotateSession,
  deleteSession,
  deleteAllSessions,
  hashToken,
} from "./token.service.js";

const PASSWORD_SALT_ROUNDS = 12;

const hashPassword = (password) => bcrypt.hash(password, PASSWORD_SALT_ROUNDS);

const checkPassword = (user, password) =>
  Boolean(user.password) && bcrypt.compare(password, user.password);

// Saves a new password and marks the time, so older access tokens stop working
const setPassword = async (user, password) => {
  user.password = await hashPassword(password);
  user.passwordChangedAt = new Date(Date.now() - 1000);
};

// The user object every ORLA app expects ({ id, name, email, role, avatar, ... })
export const toClientUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || null,
  role: user.role,
  avatar: user.profileImage?.url || null,
  isEmailVerified: Boolean(user.isEmailVerified),
  createdAt: user.createdAt,
  lastLoginAt: user.lastLoginAt || null,
});

// Login result used by login, verify email and refresh
const issueTokens = async (user, req) => ({
  user: toClientUser(user),
  accessToken: signAccessToken(user),
  refreshToken: await createSession(user._id, req),
});

const sendVerificationCode = async (user) => {
  const code = await createOtp(user._id, OTP_PURPOSE.VERIFY_EMAIL);
  await sendMail({ to: user.email, ...verifyEmailMail(user.name, code) });
};

// ---------------- Register ----------------
export const register = async (data, file) => {
  const taken = await User.findOne({ $or: [{ email: data.email }, { phone: data.phone }] });
  if (taken) {
    const field = taken.email === data.email ? "email" : "phone";
    throw new ApiError(409, `This ${field} is already registered`, {
      errors: [{ field, message: `This ${field} is already registered` }],
    });
  }

  const profileImage = file ? await uploadToCloudinary(file.buffer, "markethub/users") : null;

  const user = await User.create({
    name: data.name,
    email: data.email,
    phone: data.phone,
    role: data.role,
    password: await hashPassword(data.password),
    isEmailVerified: false,
    ...(profileImage && {
      profileImage: { url: profileImage.url, publicId: profileImage.publicId },
    }),
  });

  await sendVerificationCode(user);
  return { email: user.email };
};

// ---------------- Email verification ----------------
export const resendVerification = async (email) => {
  const user = await User.findOne({ email });
  // Same answer whether or not the email exists, so emails cannot be guessed
  if (!user || user.isEmailVerified) return;
  await sendVerificationCode(user);
};

export const verifyEmail = async ({ email, otp }, req) => {
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(400, "Code expired. Please request a new one.");
  if (user.isEmailVerified) throw new ApiError(400, "Email is already verified. Please log in.");

  await verifyOtp(user._id, OTP_PURPOSE.VERIFY_EMAIL, otp);

  user.isEmailVerified = true;
  user.lastLoginAt = new Date();
  await user.save({ validateModifiedOnly: true });

  return issueTokens(user, req); // logs the user in straight away
};

// ---------------- Login / refresh / logout ----------------
export const login = async ({ email, password }, req) => {
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await checkPassword(user, password))) {
    throw new ApiError(401, "Invalid email or password");
  }
  if (user.status !== "active") {
    throw new ApiError(403, "Your account is blocked. Please contact support.", {
      code: "ACCOUNT_BLOCKED",
    });
  }
  if (!user.isEmailVerified) {
    // Send a fresh code; ignore "please wait" if one was sent a moment ago
    await sendVerificationCode(user).catch((error) => {
      if (error.code !== "OTP_COOLDOWN") throw error;
    });
    throw new ApiError(403, "Please verify your email. We sent you a code.", {
      code: "EMAIL_NOT_VERIFIED",
    });
  }

  user.lastLoginAt = new Date();
  await user.save({ validateModifiedOnly: true });
  return issueTokens(user, req);
};

export const refresh = async (refreshToken, req) => {
  if (!refreshToken) throw new ApiError(401, "Please log in", { code: "NO_SESSION" });

  const result = await rotateSession(refreshToken, req);
  if (!result) throw new ApiError(401, "Session expired. Please log in again.", { code: "NO_SESSION" });

  const user = await User.findById(result.session.user);
  if (!user || user.status !== "active") {
    await result.session.deleteOne();
    throw new ApiError(401, "Session expired. Please log in again.", { code: "NO_SESSION" });
  }

  return { user: toClientUser(user), accessToken: signAccessToken(user), refreshToken: result.token };
};

export const logout = async (refreshToken) => {
  if (refreshToken) await deleteSession(refreshToken);
};

export const logoutAll = (userId) => deleteAllSessions(userId);

// ---------------- Forgot / reset password ----------------
export const forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user || user.status !== "active") return; // same answer either way

  try {
    const code = await createOtp(user._id, OTP_PURPOSE.RESET_PASSWORD);
    await sendMail({ to: user.email, ...resetPasswordMail(user.name, code) });
  } catch (error) {
    if (error.code !== "OTP_COOLDOWN") throw error;
  }
};

export const resetPassword = async ({ email, otp, password }) => {
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(400, "Code expired. Please request a new one.");

  await verifyOtp(user._id, OTP_PURPOSE.RESET_PASSWORD, otp);

  await setPassword(user, password);
  user.isEmailVerified = true; // the code proved they own the inbox
  await user.save({ validateModifiedOnly: true });

  await deleteAllSessions(user._id); // log out every device
};

export const changePassword = async (userId, { currentPassword, newPassword }, currentToken) => {
  const user = await User.findById(userId).select("+password");
  if (!user || !(await checkPassword(user, currentPassword))) {
    throw new ApiError(400, "Current password is wrong", {
      errors: [{ field: "currentPassword", message: "Current password is wrong" }],
    });
  }
  await setPassword(user, newPassword);
  await user.save({ validateModifiedOnly: true });

  // Keep this device logged in, log out the others
  await deleteAllSessions(user._id, currentToken);

  // Old access tokens stop working after a password change, so send a new one
  return { user: toClientUser(user), accessToken: signAccessToken(user) };
};

// ---------------- Devices (sessions) ----------------
export const listSessions = async (userId, currentToken) => {
  const currentHash = currentToken ? hashToken(currentToken) : null;
  const sessions = await Session.find({ user: userId }).sort({ lastUsedAt: -1 }).lean();
  return sessions.map((s) => ({
    id: s._id,
    userAgent: s.userAgent,
    ip: s.ip,
    createdAt: s.createdAt,
    lastUsedAt: s.lastUsedAt,
    isCurrent: s.tokenHash === currentHash,
  }));
};

export const revokeSession = async (userId, sessionId) => {
  const result = await Session.deleteOne({ _id: sessionId, user: userId });
  if (!result.deletedCount) throw new ApiError(404, "Session not found");
};
