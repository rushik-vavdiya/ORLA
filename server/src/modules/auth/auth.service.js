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

// Creates a new refresh-token session and returns the plain refresh token
const createSession = async userId => {
  const refreshToken = generateRefreshToken()

  const session = await Session.create({
    user: userId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpiry()
  })

  return { refreshToken, sessionId: session._id }
}

// The user fields that are safe to send to the client
const toAuthUser = user => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.profileImage?.url ?? null
})

// Login
export const loginUser = async ({ email, password }) => {
  const user = await User.findByEmail(email).select('+password')

  if (!user) {
    throw new ApiError(401, 'Invalid email or password')
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'Your account is not active')
  }

  // Google-only accounts have no password to compare against
  const passwordMatches =
    Boolean(user.password) && (await bcrypt.compare(password, user.password))

  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password')
  }

  const accessToken = generateAccessToken(user)
  const session = await createSession(user._id)

  return {
    accessToken,
    refreshToken: session.refreshToken,
    user: toAuthUser(user)
  }
}

// Google login: sign in, or create a new account for a first-time Google user.
// An existing email/password account is never linked automatically.
export const googleLoginUser = async ({ credential }) => {
  const google = await verifyGoogleToken(credential)

  let user = await User.findOne({ googleId: google.googleId })

  if (!user) {
    if (await User.findByEmail(google.email)) {
      throw new ApiError(
        409,
        'An account with this email already exists. Please sign in with your email and password'
      )
    }

    try {
      user = await User.create({
        name: google.name.trim().slice(0, 80) || google.email.split('@')[0],
        email: google.email,
        googleId: google.googleId
      })
    } catch (error) {
      // Two first-time logins at once: the other request created the account
      if (error.code !== 11000) throw error

      user = await User.findOne({ googleId: google.googleId })

      if (!user) {
        throw new ApiError(409, 'An account with this email already exists')
      }
    }
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'Your account is not active')
  }

  const accessToken = generateAccessToken(user)
  const session = await createSession(user._id)

  return {
    accessToken,
    refreshToken: session.refreshToken,
    user: toAuthUser(user)
  }
}

// Refresh access token and rotate refresh token
export const refreshUserSession = async refreshToken => {
  const tokenHash = hashRefreshToken(refreshToken)

  const existingSession = await Session.findOne({
    refreshTokenHash: tokenHash
  }).select('+refreshTokenHash')

  if (!existingSession) {
    throw new ApiError(401, 'Invalid refresh token')
  }

  // A used token was sent again, so revoke every session of this user
  if (existingSession.revokedAt) {
    await Session.updateMany(
      { user: existingSession.user, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    )

    throw new ApiError(401, 'Refresh token reuse detected. Please log in again')
  }

  if (existingSession.expiresAt <= new Date()) {
    throw new ApiError(401, 'Refresh token has expired')
  }

  // Revoke this session in one step, so two refreshes at the same time
  // cannot both rotate the same token
  const claimedSession = await Session.findOneAndUpdate(
    {
      _id: existingSession._id,
      revokedAt: null,
      // Mongoose removes query operators unless they are marked as trusted
      expiresAt: mongoose.trusted({ $gt: new Date() })
    },
    { $set: { revokedAt: new Date() } },
    { new: false }
  )

  if (!claimedSession) {
    throw new ApiError(401, 'Refresh token is no longer valid')
  }

  const user = await User.findById(existingSession.user)

  if (!user || user.status !== 'active') {
    throw new ApiError(401, 'User account is unavailable')
  }

  const accessToken = generateAccessToken(user)
  const newSession = await createSession(user._id)

  await Session.findByIdAndUpdate(existingSession._id, {
    $set: { replacedBy: newSession.sessionId }
  })

  return {
    accessToken,
    refreshToken: newSession.refreshToken,
    user: toAuthUser(user)
  }
}

// Logout current refresh-token session
export const logoutUser = async refreshToken => {
  const tokenHash = hashRefreshToken(refreshToken)

  await Session.findOneAndUpdate(
    { refreshTokenHash: tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}
