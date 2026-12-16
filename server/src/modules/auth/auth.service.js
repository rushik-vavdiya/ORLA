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

// Saves a new login session and returns its refresh token
const createSession = async userId => {
  const refreshToken = generateRefreshToken()

  const session = await Session.create({
    user: userId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpiry()
  })

  return { refreshToken: refreshToken, sessionId: session._id }
}

// The user fields that are safe to send to the client
const toAuthUser = user => {
  let avatar = null

  if (user.profileImage && user.profileImage.url) {
    avatar = user.profileImage.url
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: avatar
  }
}

// What the client receives after a successful login
const startLogin = async user => {
  const accessToken = generateAccessToken(user)
  const session = await createSession(user._id)

  return {
    accessToken: accessToken,
    refreshToken: session.refreshToken,
    user: toAuthUser(user)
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

  return startLogin(user)
}

// Creates an account for someone who signs in with Google the first time
const createGoogleUser = async google => {
  // We never connect Google to an existing email account automatically
  const emailUser = await User.findByEmail(google.email)

  if (emailUser) {
    throw new ApiError(
      409,
      'An account with this email already exists. Please sign in with your email and password'
    )
  }

  let name = google.name.trim().slice(0, 80)

  if (!name) {
    name = google.email.split('@')[0]
  }

  try {
    const user = await User.create({
      name: name,
      email: google.email,
      googleId: google.googleId
    })

    return user
  } catch (error) {
    // 11000 = already saved. Two logins came at once and the other one won.
    if (error.code !== 11000) {
      throw error
    }

    const user = await User.findOne({ googleId: google.googleId })

    if (!user) {
      throw new ApiError(409, 'An account with this email already exists')
    }

    return user
  }
}

export const googleLoginUser = async ({ credential }) => {
  const google = await verifyGoogleToken(credential)

  let user = await User.findOne({ googleId: google.googleId })

  if (!user) {
    user = await createGoogleUser(google)
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'Your account is not active')
  }

  return startLogin(user)
}

// Two tabs can refresh the same cookie within this window without being
// treated as theft. Outside it, reuse still signs the user out everywhere.
const REFRESH_REUSE_GRACE_MS = 30_000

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
    user: toAuthUser(user),
    sessionId: newSession.sessionId
  }
}

// Gives a new access token and a new refresh token. The old one stops working.
// Each successful refresh also extends the login window by another 7 days.
export const refreshUserSession = async refreshToken => {
  const tokenHash = hashRefreshToken(refreshToken)

  const oldSession = await Session.findOne({
    refreshTokenHash: tokenHash
  }).select('+refreshTokenHash')

  if (!oldSession) {
    throw new ApiError(401, 'Invalid refresh token')
  }

  // Already rotated (common with two open tabs). Within the grace window,
  // mint a fresh session instead of wiping every login for this user.
  if (oldSession.revokedAt) {
    const revokedAge = Date.now() - new Date(oldSession.revokedAt).getTime()

    if (oldSession.replacedBy && revokedAge <= REFRESH_REUSE_GRACE_MS) {
      const issued = await issueTokensForUser(oldSession.user)
      return {
        accessToken: issued.accessToken,
        refreshToken: issued.refreshToken,
        user: issued.user
      }
    }

    await Session.updateMany(
      { user: oldSession.user, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    )

    throw new ApiError(401, 'Refresh token reuse detected. Please log in again')
  }

  if (oldSession.expiresAt <= new Date()) {
    throw new ApiError(401, 'Refresh token has expired')
  }

  // Find and revoke in one step, so two requests cannot use the same token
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
    // Lost the race to another refresh — treat as concurrent rotation
    const raced = await Session.findById(oldSession._id).select('revokedAt replacedBy user')

    if (
      raced?.revokedAt &&
      raced.replacedBy &&
      Date.now() - new Date(raced.revokedAt).getTime() <= REFRESH_REUSE_GRACE_MS
    ) {
      const issued = await issueTokensForUser(raced.user)
      return {
        accessToken: issued.accessToken,
        refreshToken: issued.refreshToken,
        user: issued.user
      }
    }

    throw new ApiError(401, 'Refresh token is no longer valid')
  }

  const issued = await issueTokensForUser(oldSession.user)

  // Remember which session replaced the old one
  await Session.findByIdAndUpdate(oldSession._id, {
    $set: { replacedBy: issued.sessionId }
  })

  return {
    accessToken: issued.accessToken,
    refreshToken: issued.refreshToken,
    user: issued.user
  }
}

export const logoutUser = async refreshToken => {
  const tokenHash = hashRefreshToken(refreshToken)

  await Session.findOneAndUpdate(
    { refreshTokenHash: tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}
