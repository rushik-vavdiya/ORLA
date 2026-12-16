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

// Gives a new access token and a new refresh token. The old one stops working.
export const refreshUserSession = async refreshToken => {
  const tokenHash = hashRefreshToken(refreshToken)

  const oldSession = await Session.findOne({
    refreshTokenHash: tokenHash
  }).select('+refreshTokenHash')

  if (!oldSession) {
    throw new ApiError(401, 'Invalid refresh token')
  }

  // An already used token means it may be stolen: log out everywhere
  if (oldSession.revokedAt) {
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
    throw new ApiError(401, 'Refresh token is no longer valid')
  }

  const user = await User.findById(oldSession.user)

  if (!user || user.status !== 'active') {
    throw new ApiError(401, 'User account is unavailable')
  }

  const accessToken = generateAccessToken(user)
  const newSession = await createSession(user._id)

  // Remember which session replaced the old one
  await Session.findByIdAndUpdate(oldSession._id, {
    $set: { replacedBy: newSession.sessionId }
  })

  return {
    accessToken: accessToken,
    refreshToken: newSession.refreshToken,
    user: toAuthUser(user)
  }
}

export const logoutUser = async refreshToken => {
  const tokenHash = hashRefreshToken(refreshToken)

  await Session.findOneAndUpdate(
    { refreshTokenHash: tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}
