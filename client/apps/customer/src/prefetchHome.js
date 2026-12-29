import { getAllCategories } from '@shared/api/category.api.js'
import { getPublicSiteSettings } from '@shared/api/siteSettings.api.js'
import {
  getAllProducts,
  getBestSellers,
  getFeaturedOffers,
  getFeaturedProducts,
  getFeaturedSellerGroups
} from '@shared/api/products.api.js'

const prefetchBelowFold = () => {
  getAllProducts(1, 8, {
    category: 'men',
    sortBy: 'publishedAt',
    order: 'desc'
  }).catch(() => {})
  getBestSellers().catch(() => {})
  getFeaturedProducts().catch(() => {})
  getFeaturedOffers().catch(() => {})
  getAllProducts(1, 12, { sortBy: 'rating' }).catch(() => {})
  getFeaturedSellerGroups().catch(() => {})
}

// Start the homepage requests while React is still booting, so the first
// paint does not wait for those round trips to begin. Below-the-fold lists
// load once the first screen is idle, so scrolling does not wait on them.
export const prefetchHome = () => {
  getAllCategories().catch(() => {})
  getPublicSiteSettings().catch(() => {})
  getAllProducts(1, 8, {
    category: 'women',
    sortBy: 'publishedAt',
    order: 'desc'
  }).catch(() => {})
  getAllProducts(1, 1, { sortBy: 'publishedAt', order: 'desc' }).catch(() => {})

  const start = () => {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => prefetchBelowFold(), { timeout: 1800 })
      return
    }
    prefetchBelowFold()
  }

  setTimeout(start, 900)
}
