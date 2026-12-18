import { Router } from 'express'
import {
  productSitemapController,
  robotsController,
  sitemapIndexController,
  staticSitemapController
} from './site-seo.controller.js'

const router = Router()

router.get('/robots.txt', robotsController)
router.get('/sitemap.xml', sitemapIndexController)
router.get('/sitemap-static.xml', staticSitemapController)
router.get('/sitemap-products-:page.xml', productSitemapController)

export default router
