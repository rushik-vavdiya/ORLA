import { ApiError } from '../../utils/ApiError.js'
import Category from '../category/category.model.js'
import Product from '../product/product.model.js'
import Seller from '../seller/seller.model.js'
import { getPublicSiteSettings } from '../site-settings/site-settings.service.js'

const SITEMAP_CHUNK_SIZE = 45000

const STATIC_PAGES = [
  ['home', '/'],
  ['about', '/about'],
  ['faq', '/faq'],
  ['contact', '/contact'],
  ['delivery', '/deliver-with-orla'],
  ['sell', '/sell-on-orla'],
  ['shipping', '/shipping'],
  ['returns', '/returns'],
  ['privacy', '/privacy'],
  ['terms', '/terms'],
  ['sizeGuide', '/size-guide']
]

const xmlEscape = value =>
  String(value).replace(/[<>&'"]/g, character => {
    const entities = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      "'": '&apos;',
      '"': '&quot;'
    }

    return entities[character]
  })

const getSiteOrigin = async () => {
  const settings = await getPublicSiteSettings()
  const configuredUrl = settings.seo.siteUrl || process.env.FRONTEND_URL

  if (!configuredUrl) {
    throw new ApiError(503, 'Set the storefront URL in Admin Settings to enable SEO feeds')
  }

  try {
    const parsedUrl = new URL(configuredUrl)
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('Unsupported URL')
    return { origin: parsedUrl.origin, settings }
  } catch {
    throw new ApiError(503, 'The storefront URL in Admin Settings is invalid')
  }
}

const makeUrl = (origin, path) => new URL(path, `${origin}/`).href

const getCanonicalPath = (page, path, values = {}) =>
  page?.canonicalPath
    ? page.canonicalPath.replace(/\{\{([a-zA-Z]+)\}\}/g, (_match, key) =>
        values[key] || (key === 'path' ? path : '')
      )
    : path

const makeUrlEntry = (url, lastModified) => {
  const modified = lastModified ? `<lastmod>${lastModified.toISOString()}</lastmod>` : ''
  return `<url><loc>${xmlEscape(url)}</loc>${modified}</url>`
}

const siteDisallowsIndexing = settings =>
  settings.seo.robotsPolicy?.startsWith('noindex')

const sendUrlSet = entries =>
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join('')}</urlset>`

export const getRobotsText = async () => {
  const { origin } = await getSiteOrigin()

  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /seller/',
    'Disallow: /delivery/',
    `Sitemap: ${makeUrl(origin, '/sitemap.xml')}`,
    ''
  ].join('\n')
}

export const getSitemapIndex = async () => {
  const { origin, settings } = await getSiteOrigin()
  const pageSettings = settings.seo.pages || {}
  const entries = siteDisallowsIndexing(settings)
    ? []
    : [`<sitemap><loc>${xmlEscape(makeUrl(origin, '/sitemap-static.xml'))}</loc></sitemap>`]

  if (
    !siteDisallowsIndexing(settings) &&
    !pageSettings.product?.noIndex &&
    !pageSettings.product?.noFollow
  ) {
    const productSlugs = await Product.distinct('slug', { status: 'active' })
    const sitemapCount = Math.ceil(productSlugs.length / SITEMAP_CHUNK_SIZE)

    for (let page = 1; page <= sitemapCount; page += 1) {
      entries.push(
        `<sitemap><loc>${xmlEscape(makeUrl(origin, `/sitemap-products-${page}.xml`))}</loc></sitemap>`
      )
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join('')}</sitemapindex>`
}

export const getStaticSitemap = async () => {
  const { origin, settings } = await getSiteOrigin()
  const pageSettings = settings.seo.pages || {}
  const entries = []

  for (const [pageId, path] of STATIC_PAGES) {
    const page = pageSettings[pageId] || {}
    if (siteDisallowsIndexing(settings) || page.noIndex || page.noFollow) continue
    entries.push(makeUrlEntry(makeUrl(origin, getCanonicalPath(page, path))))
  }

  if (
    !siteDisallowsIndexing(settings) &&
    !pageSettings.collection?.noIndex &&
    !pageSettings.collection?.noFollow
  ) {
    const categories = await Category.find({ status: 'active' })
      .select('slug path updatedAt')
      .lean()

    for (const category of categories) {
      const path = (category.path || category.slug)
        .split('/')
        .map(encodeURIComponent)
        .join('/')
      const collectionPath = `/collection/${path}`
      entries.push(
        makeUrlEntry(
          makeUrl(
            origin,
            getCanonicalPath(pageSettings.collection, collectionPath, {
              slug: encodeURIComponent(category.slug),
              categoryPath: path
            })
          ),
          category.updatedAt
        )
      )
    }
  }

  if (
    !siteDisallowsIndexing(settings) &&
    !pageSettings.seller?.noIndex &&
    !pageSettings.seller?.noFollow
  ) {
    const sellers = await Seller.find({ approvalStatus: 'approved' })
      .select('storeSlug updatedAt')
      .lean()

    for (const seller of sellers) {
      const path = `/sellers/${encodeURIComponent(seller.storeSlug)}`
      entries.push(
        makeUrlEntry(
          makeUrl(
            origin,
            getCanonicalPath(pageSettings.seller, path, {
              slug: encodeURIComponent(seller.storeSlug)
            })
          ),
          seller.updatedAt
        )
      )
    }
  }

  return sendUrlSet(entries)
}

export const getProductSitemap = async pageNumber => {
  const { origin, settings } = await getSiteOrigin()

  if (
    siteDisallowsIndexing(settings) ||
    settings.seo.pages?.product?.noIndex ||
    settings.seo.pages?.product?.noFollow
  ) {
    return sendUrlSet([])
  }

  const productSlugs = (await Product.distinct('slug', { status: 'active' })).sort()
  const start = (pageNumber - 1) * SITEMAP_CHUNK_SIZE
  if (pageNumber > 1 && start >= productSlugs.length) {
    throw new ApiError(404, 'Sitemap page not found')
  }
  const entries = productSlugs
    .slice(start, start + SITEMAP_CHUNK_SIZE)
    .map(slug => {
      const encodedSlug = encodeURIComponent(slug)
      const path = `/products/${encodedSlug}`
      return makeUrlEntry(
        makeUrl(
          origin,
          getCanonicalPath(settings.seo.pages?.product, path, { slug: encodedSlug })
        )
      )
    })

  return sendUrlSet(entries)
}
