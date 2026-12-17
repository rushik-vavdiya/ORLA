import jwt from 'jsonwebtoken'
import { randomBytes, createHash } from 'node:crypto'
import { env } from '../../config/env.js'

// Builds a short-lived JWT the client sends on each API request
export const generateAccessToken = user => {
  const payload = { role: user.role }

  const signOptions = {
    subject: user._id.toString(),
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    issuer: 'markethub-api',
    audience: 'markethub-client',
    algorithm: 'HS256'
  }

  return jwt.sign(payload, env.JWT_ACCESS_SECRET, signOptions)
}

// Creates a long random string used to obtain a new access token
export const generateRefreshToken = () => {
  return randomBytes(64).toString('hex')
}

// Stores only this hash in the database, never the raw refresh token
export const hashRefreshToken = rawToken => {
  return createHash('sha256').update(rawToken).digest('hex')
}

// When the refresh token should stop working (now plus configured days)
export const getRefreshTokenExpiry = () => {
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + env.REFRESH_TOKEN_EXPIRES_DAYS)

  return expiresAt
}