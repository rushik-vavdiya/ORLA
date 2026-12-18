import { asyncHandler } from '../../utils/asyncHandler.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  getProductSitemap,
  getRobotsText,
  getSitemapIndex,
  getStaticSitemap
} from './site-seo.service.js'

const sendSeoFile = (res, content, contentType) =>
  res
    .status(200)
    .type(contentType)
    .set('Cache-Control', 'public, max-age=3600')
    .send(content)

export const robotsController = asyncHandler(async (_req, res) =>
  sendSeoFile(res, await getRobotsText(), 'text/plain')
)

export const sitemapIndexController = asyncHandler(async (_req, res) =>
  sendSeoFile(res, await getSitemapIndex(), 'application/xml')
)

export const staticSitemapController = asyncHandler(async (_req, res) =>
  sendSeoFile(res, await getStaticSitemap(), 'application/xml')
)

export const productSitemapController = asyncHandler(async (req, res) => {
  const pageNumber = Number(req.params.page)
  if (!Number.isSafeInteger(pageNumber) || pageNumber < 1) {
    throw new ApiError(400, 'Sitemap page must be a positive integer')
  }

  return sendSeoFile(res, await getProductSitemap(pageNumber), 'application/xml')
})
