import googleClient from '../config/google.config.js'
import { env } from '../config/env.js'
import { ApiError } from './ApiError.js'

// Verifies a Google ID token (signature, audience, expiry) and returns only
// the profile fields the app needs.
const verifyGoogleToken = async (credential) => {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new ApiError(503, 'Google login is not configured')
  }

  let payload

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID
    })
    payload = ticket.getPayload()
  } catch {
    throw new ApiError(401, 'Invalid Google token')
  }

  if (!payload?.sub || !payload.email || !payload.email_verified) {
    throw new ApiError(401, 'Your Google email is not verified')
  }

  return {
    googleId: payload.sub,
    name: payload.name || '',
    email: payload.email.toLowerCase()
  }
}

export default verifyGoogleToken
