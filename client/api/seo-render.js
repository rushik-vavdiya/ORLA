import {
  buildSeoMetadata,
  getSeoPageId
} from '../shared/utils/siteSeo.js'

const DEFAULT_API_BASE = 'https://orla-backend.onrender.com/api/v1'

const escapeHtml = value =>
  String(value ?? '').replace(/[&<>"']/g, character => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }

    return entities[character]
  })

const getApiBase = () => {
  const configured = process.env.SEO_API_URL || process.env.VITE_API_URL || ''
  if (!configured.startsWith('http://') && !configured.startsWith('https://')) {
    return DEFAULT_API_BASE
  }

  const url = new URL(configured)
  const path = url.pathname.replace(/\/+$/, '')
  if (path.endsWith('/api/v1')) return `${url.origin}${path}`
  if (path.endsWith('/api')) return `${url.origin}${path}/v1`
  return `${url.origin}${path}/api/v1`
}

const getPublicData = async (apiBase, route) => {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)

  try {
    const response = await fetch(`${apiBase}${route}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    })
    if (!response.ok) {
      const error = new Error(`SEO data request failed with status ${response.status}`)
      error.status = response.status
      throw error
    }

    const body = await response.json()
    const data = body?.data
    if (data === undefined) throw new Error('SEO data response did not contain data')
    return data
  } finally {
    clearTimeout(timeout)
  }
}

const getProductMetadata = async (apiBase, pathname, siteOrigin) => {
  const slug = decodeURIComponent(pathname.split('/').filter(Boolean).pop() || '')
  if (!slug) return { noIndex: true }

  try {
    const product = await getPublicData(apiBase, `/products/public/${encodeURIComponent(slug)}`)
    const images = (product.images || [])
      .filter(image => image?.url)
      .sort((first, second) => (first.position ?? 0) - (second.position ?? 0))
      .map(image => image.url)

    return {
      title: product.title,
      slug: product.slug,
      description: product.description,
      image: images[0],
      type: 'product',
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.title,
        description: product.description,
        ...(images.length ? { image: images } : {}),
        ...(product.sku ? { sku: product.sku } : {}),
        ...(Number.isFinite(product.pricePaise)
          ? {
              offers: {
                '@type': 'Offer',
                priceCurrency: 'INR',
                price: (product.pricePaise / 100).toFixed(2),
                availability:
                  product.stockQuantity > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
                url: `${siteOrigin}${pathname}`
              }
            }
          : {})
      }
    }
  } catch (error) {
    if (error.status === 404) return { noIndex: true }
    throw error
  }
}

const getCollectionMetadata = async (apiBase, pathname) => {
  const categories = await getPublicData(apiBase, '/categories')
  const categoryPath = decodeURIComponent(pathname.replace(/^\/collection\/?/, '').replace(/\/$/, ''))
  if (!categoryPath) {
    return {
      title: 'Shop collections',
      description: 'Explore considered pieces from independent labels, curated for women and men.'
    }
  }

  const lastSegment = categoryPath.split('/').pop()
  const category = categories.find(
    item => item.path === categoryPath || item.slug === lastSegment
  )
  if (!category) return { title: 'Collection', noIndex: true }

  return {
    title: category.name,
    categoryPath: category.path || category.slug,
    description: category.description,
    image: category.bannerImage
  }
}

const getSellerMetadata = async (apiBase, pathname, siteOrigin) => {
  const storeSlug = decodeURIComponent(pathname.split('/').filter(Boolean).pop() || '')
  const sellers = await getPublicData(apiBase, '/products/sellers')
  const seller = sellers.find(item => item.storeSlug === storeSlug)
  if (!seller) return { title: 'Seller storefront', noIndex: true }

  const image = seller.logo?.url || seller.profileImage?.url
  return {
    title: seller.storeName,
    slug: seller.storeSlug,
    description: seller.description,
    image,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: seller.storeName,
      description: seller.description,
      url: `${siteOrigin}${pathname}`,
      ...(image ? { image } : {})
    }
  }
}

const getRequestOrigin = (request, seo) => {
  const host = String(request.headers.host || '').split(',')[0].trim().toLowerCase()
  const configuredHost = seo.siteUrl ? new URL(seo.siteUrl).host.toLowerCase() : ''
  const vercelHost = String(process.env.VERCEL_URL || '').toLowerCase()
  const frontendHost = process.env.FRONTEND_URL
    ? new URL(process.env.FRONTEND_URL).host.toLowerCase()
    : ''
  const isVercelHost = host.endsWith('.vercel.app')

  if (
    !host ||
    (host !== configuredHost &&
      host !== vercelHost &&
      host !== frontendHost &&
      !isVercelHost)
  ) {
    throw new Error('SEO render request host is not a configured storefront host')
  }

  return `https://${host}`
}

const replaceMeta = (html, attribute, name, content) => {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(
    `<meta\\b(?=[^>]*\\b${attribute}\\s*=\\s*["']${escapedName}["'])[^>]*>`,
    'i'
  )
  const tag = content
    ? `<meta ${attribute}="${escapeHtml(name)}" content="${escapeHtml(content)}" />`
    : ''

  if (pattern.test(html)) return html.replace(pattern, tag)
  if (!tag) return html
  return html.replace(/<\/head>/i, `${tag}</head>`)
}

const injectMetadata = (html, metadata) => {
  let output = html.replace(
    /<title\b[^>]*>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(metadata.title)}</title>`
  )
  const tags = [
    ['name', 'description', metadata.description],
    ['name', 'keywords', metadata.keywords],
    ['name', 'robots', metadata.robots],
    ['name', 'googlebot', metadata.robots],
    ['name', 'author', metadata.author],
    ['name', 'google-site-verification', metadata.googleSiteVerification],
    ['name', 'msvalidate.01', metadata.bingSiteVerification],
    ['name', 'yandex-verification', metadata.yandexSiteVerification],
    ['name', 'p:domain_verify', metadata.pinterestSiteVerification],
    ['property', 'og:type', metadata.type],
    ['property', 'og:site_name', metadata.siteName],
    ['property', 'og:locale', metadata.ogLocale],
    ['property', 'fb:app_id', metadata.facebookAppId],
    ['property', 'og:title', metadata.title],
    ['property', 'og:description', metadata.description],
    ['property', 'og:url', metadata.canonicalUrl],
    ['property', 'og:image', metadata.image],
    ['name', 'twitter:card', metadata.image ? 'summary_large_image' : 'summary'],
    ['name', 'twitter:title', metadata.title],
    ['name', 'twitter:description', metadata.description],
    ['name', 'twitter:image', metadata.image],
    ['name', 'twitter:site', metadata.twitterHandle],
    ['name', 'twitter:creator', metadata.twitterCreator]
  ]

  for (const [attribute, name, content] of tags) {
    output = replaceMeta(output, attribute, name, content)
  }

  const canonicalPattern = /<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>/i
  const canonicalTag = metadata.canonicalUrl
    ? `<link rel="canonical" href="${escapeHtml(metadata.canonicalUrl)}" />`
    : ''
  output = canonicalPattern.test(output)
    ? output.replace(canonicalPattern, canonicalTag)
    : output.replace(/<\/head>/i, `${canonicalTag}</head>`)

  const jsonLd = JSON.stringify(metadata.structuredData).replace(/</g, '\\u003c')
  const scriptTag = `<script id="site-seo-jsonld" type="application/ld+json">${jsonLd}</script>`
  const scriptPattern =
    /<script\b(?=[^>]*\bid\s*=\s*["']site-seo-jsonld["'])[^>]*>[\s\S]*?<\/script>/i
  output = scriptPattern.test(output)
    ? output.replace(scriptPattern, scriptTag)
    : output.replace(/<\/head>/i, `${scriptTag}</head>`)

  return output
}

export default async function seoRenderHandler(request, response) {
  try {
    const apiBase = getApiBase()
    const settings = await getPublicData(apiBase, '/site-settings')
    const requestOrigin = getRequestOrigin(request, settings.seo || {})
    const siteOrigin = new URL(settings.seo?.siteUrl || requestOrigin).origin
    const rawPath = Array.isArray(request.query?.path)
      ? request.query.path[0]
      : request.query?.path || '/'
    const parsedPath = new URL(String(rawPath), requestOrigin)
    if (parsedPath.origin !== requestOrigin) throw new Error('Invalid SEO render path')
    const pathname = parsedPath.pathname
    const pageId = getSeoPageId(pathname)
    const dynamic =
      pageId === 'product'
        ? await getProductMetadata(apiBase, pathname, siteOrigin)
        : pageId === 'collection'
          ? await getCollectionMetadata(apiBase, pathname)
          : pageId === 'seller'
            ? await getSellerMetadata(apiBase, pathname, siteOrigin)
            : {}

    const seo = {
      ...settings.seo,
      siteUrl: settings.seo?.siteUrl || requestOrigin
    }
    const metadata = buildSeoMetadata({
      seo,
      logoUrl: settings.logoUrl,
      footer: settings.footer,
      pageId,
      pathname,
      dynamic
    })
    const shellResponse = await fetch(`${requestOrigin}/index.html`)
    if (!shellResponse.ok) {
      throw new Error(`Could not load storefront HTML shell (${shellResponse.status})`)
    }

    const html = injectMetadata(await shellResponse.text(), metadata)
    response.statusCode = 200
    response.setHeader('Content-Type', 'text/html; charset=utf-8')
    response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300')
    response.setHeader('Vary', 'User-Agent')
    response.end(html)
  } catch (error) {
    console.error('Could not render SEO metadata for storefront request', error)
    response.statusCode = 502
    response.setHeader('Content-Type', 'text/plain; charset=utf-8')
    response.end('Storefront SEO metadata could not be generated')
  }
}
