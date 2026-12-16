import jwt from 'jsonwebtoken'
import { randomBytes, createHash } from 'node:crypto'
import { env } from '../../config/env.js'

// Short-lived token that the client sends with every request
export const generateAccessToken = user => {
  const payload = { role: user.role }

  const options = {
    subject: user._id.toString(),
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    issuer: 'markethub-api',
    audience: 'markethub-client',
    algorithm: 'HS256'
  }

  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options)
}

// Long random text used to get a new access token
export const generateRefreshToken = () => {
  return randomBytes(64).toString('hex')
}

// We save only this hash in the database, never the token itself
export const hashRefreshToken = token => {
  return createHash('sha256').update(token).digest('hex')
}

export const getRefreshTokenExpiry = () => {
  const expiry = new Date()
  expiry.setDate(expiry.getDate() + env.REFRESH_TOKEN_EXPIRES_DAYS)

  return expiry
}
