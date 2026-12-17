import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import User from '../user/user.model.js'
import Session from './session.model.js'
import { ApiError } from '../../utils/ApiError.js'
import verifyGoogleToken from '../../utils/googleAuth.js'
import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry
} from './token.service.js'

// Two tabs can refresh the same cookie within this window without being
// treated as theft. Outside it, reuse still signs the user out everywhere.
const REFRESH_REUSE_GRACE_MS = 30_000

// Persists a login session and returns the plain refresh token plus session id
const createSession = async userId => {
  const refreshToken = generateRefreshToken()

  const session = await Session.create({
    user: userId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpiry()
  })

  return { refreshToken, sessionId: session._id }
}

// Picks only the user fields that are safe to return to the client
const formatUserForClient = user => {
  let avatar = null

  if (user.profileImage && user.profileImage.url) {
    avatar = user.profileImage.url
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar
  }
}

// Loads the user, mints tokens, and includes the new session id (for rotation)
const issueTokensForUser = async userId => {
  const user = await User.findById(userId)

  if (!user || user.status !== 'active') {
    throw new ApiError(401, 'User account is unavailable')
  }

  const accessToken = generateAccessToken(user)
  const newSession = await createSession(user._id)

  return {
    accessToken,
    refreshToken: newSession.refreshToken,
    user: formatUserForClient(user),
    sessionId: newSession.sessionId
  }
}

// Strips internal session id — shape returned after login or refresh
const toLoginOrRefreshPayload = tokenBundle => ({
  accessToken: tokenBundle.accessToken,
  refreshToken: tokenBundle.refreshToken,
  user: tokenBundle.user
})

// True when a revocation happened recently enough to allow a grace refresh
const isWithinReuseGrace = revokedAt => {
  const millisecondsSinceRevoked = Date.now() - new Date(revokedAt).getTime()
  return millisecondsSinceRevoked <= REFRESH_REUSE_GRACE_MS
}

// If a revoked session is still inside the grace window, mint fresh tokens
const tryGracePeriodRefresh = async session => {
  if (!session || !session.revokedAt || !session.replacedBy) {
    return null
  }

  if (!isWithinReuseGrace(session.revokedAt)) {
    return null
  }

  const tokenBundle = await issueTokensForUser(session.user)
  return toLoginOrRefreshPayload(tokenBundle)
}

// Signs the user out on every device by revoking all active sessions
const revokeAllActiveSessionsForUser = async userId => {
  await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}

// Issues access and refresh tokens after a successful password or Google login
const completeLoginForUser = async user => {
  const accessToken = generateAccessToken(user)
  const session = await createSession(user._id)

  return {
    accessToken,
    refreshToken: session.refreshToken,
    user: formatUserForClient(user)
  }
}

// Login with email and password
export const loginUser = async ({ email, password }) => {
  const user = await User.findByEmail(email).select('+password')

  if (!user) {
    throw new ApiError(401, 'Invalid email or password')
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'Your account is not active')
  }

  // Google-only accounts have no password
  if (!user.password) {
    throw new ApiError(401, 'Invalid email or password')
  }

  const passwordMatches = await bcrypt.compare(password, user.password)

  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password')
  }

  return completeLoginForUser(user)
}

// Registers a new user from Google sign-in when no matching account exists
const createGoogleUser = async googleProfile => {
  // We never connect Google to an existing email account automatically
  const emailUser = await User.findByEmail(googleProfile.email)

  if (emailUser) {
    throw new ApiError(
      409,
      'An account with this email already exists. Please sign in with your email and password'
    )
  }

  let name = googleProfile.name.trim().slice(0, 80)

  if (!name) {
    name = googleProfile.email.split('@')[0]
  }

  try {
    const user = await User.create({
      name,
      email: googleProfile.email,
      googleId: googleProfile.googleId
    })

    return user
  } catch (error) {
    // 11000 = already saved. Two logins came at once and the other one won.
    if (error.code !== 11000) {
      throw error
    }

    const user = await User.findOne({ googleId: googleProfile.googleId })

    if (!user) {
      throw new ApiError(409, 'An account with this email already exists')
    }

    return user
  }
}

// Login or register using a Google ID token
export const googleLoginUser = async ({ credential }) => {
  const googleProfile = await verifyGoogleToken(credential)

  let user = await User.findOne({ googleId: googleProfile.googleId })

  if (!user) {
    user = await createGoogleUser(googleProfile)
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'Your account is not active')
  }

  return completeLoginForUser(user)
}

// Rotates refresh token and extends the login window; detects token reuse
export const refreshUserSession = async refreshToken => {
  const tokenHash = hashRefreshToken(refreshToken)

  const oldSession = await Session.findOne({
    refreshTokenHash: tokenHash
  }).select('+refreshTokenHash')

  if (!oldSession) {
    throw new ApiError(401, 'Invalid refresh token')
  }

  // Already rotated (common with two open tabs)
  if (oldSession.revokedAt) {
    const graceResponse = await tryGracePeriodRefresh(oldSession)

    if (graceResponse) {
      return graceResponse
    }

    await revokeAllActiveSessionsForUser(oldSession.user)

    throw new ApiError(401, 'Refresh token reuse detected. Please log in again')
  }

  if (oldSession.expiresAt <= new Date()) {
    throw new ApiError(401, 'Refresh token has expired')
  }

  // Claim and revoke in one step so two requests cannot use the same token
  const claimedSession = await Session.findOneAndUpdate(
    {
      _id: oldSession._id,
      revokedAt: null,
      expiresAt: mongoose.trusted({ $gt: new Date() }) // $gt means "greater than"
    },
    { $set: { revokedAt: new Date() } },
    { new: false }
  )

  if (!claimedSession) {
    const sessionAfterRace = await Session.findById(oldSession._id).select(
      'revokedAt replacedBy user'
    )

    const graceResponse = await tryGracePeriodRefresh(sessionAfterRace)

    if (graceResponse) {
      return graceResponse
    }

    throw new ApiError(401, 'Refresh token is no longer valid')
  }

  const tokenBundle = await issueTokensForUser(oldSession.user)

  await Session.findByIdAndUpdate(oldSession._id, {
    $set: { replacedBy: tokenBundle.sessionId }
  })

  return toLoginOrRefreshPayload(tokenBundle)
}

// Revokes the session tied to this refresh token (logout)
export const logoutUser = async refreshToken => {
  const tokenHash = hashRefreshToken(refreshToken)

  await Session.findOneAndUpdate(
    { refreshTokenHash: tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}