import { Router } from 'express'
import {
  authenticate,
  authorizeRoles
} from '../../middlewares/auth.middleware.js'
import { validate } from '../../middlewares/validate.middleware.js'
import {
  addWishlistItemSchema,
  getAllWishlistsQuerySchema,
  wishlistProductIdSchema
} from './wishlist.validation.js'
import {
  addToWishlistController,
  clearWishlistController,
  getAllWishlistsController,
  getWishlistController,
  removeFromWishlistController
} from './wishlist.controller.js'

const router = Router()

router.use(authenticate)

router.get(
  '/admin',
  authorizeRoles('admin'),
  validate(getAllWishlistsQuerySchema, 'query'),
  getAllWishlistsController
)
router.get('/', getWishlistController)
router.post('/', validate(addWishlistItemSchema, 'body'), addToWishlistController)
router.delete('/', clearWishlistController)
router.delete(
  '/:productId',
  validate(wishlistProductIdSchema, 'params'),
  removeFromWishlistController
)

export default router
