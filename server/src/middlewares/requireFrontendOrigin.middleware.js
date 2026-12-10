import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

const frontendOrigin = new URL(env.FRONTEND_URL).origin

export const requireFrontendOrigin = (req, res, next) => {
  if (req.get('origin') !== frontendOrigin) {
    return next(new ApiError(403, 'Request origin is not allowed'))
  }

  return next()
}
