const defaultDescription =
  'Discover independent fashion labels and considered pieces for women and men at ORLA.'

export const SEO_PAGE_OPTIONS = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'about', label: 'About', path: '/about' },
  { id: 'faq', label: 'FAQ', path: '/faq' },
  { id: 'contact', label: 'Contact', path: '/contact' },
  { id: 'delivery', label: 'Delivery partner', path: '/deliver-with-orla' },
  { id: 'sell', label: 'Sell on ORLA', path: '/sell-on-orla' },
  { id: 'shipping', label: 'Shipping policy', path: '/shipping' },
  { id: 'returns', label: 'Returns policy', path: '/returns' },
  { id: 'privacy', label: 'Privacy policy', path: '/privacy' },
  { id: 'terms', label: 'Terms', path: '/terms' },
  { id: 'sizeGuide', label: 'Size guide', path: '/size-guide' },
  { id: 'collection', label: 'Collections', path: '/collection/*' },
  { id: 'product', label: 'Product details', path: '/products/:slug' },
  { id: 'seller', label: 'Seller storefront', path: '/sellers/:storeSlug' }
]

const pageFallbacks = {
  home: { title: 'Independent fashion marketplace', description: defaultDescription },
  about: { title: 'About ORLA', description: 'Learn about ORLA and the independent labels behind our curated fashion marketplace.' },
  faq: { title: 'Frequently asked questions', description: 'Find answers to common questions about shopping, orders, delivery, returns, and ORLA.' },
  contact: { title: 'Contact ORLA', description: 'Get in touch with the ORLA team for help with shopping, orders, or partnerships.' },
  delivery: { title: 'Deliver with ORLA', description: 'Learn how to join ORLA as a delivery partner.' },
  sell: { title: 'Sell on ORLA', description: 'Bring your independent fashion label to ORLA and reach customers who value considered design.' },
  shipping: { title: 'Shipping information', description: 'Read ORLA shipping options, delivery times, and important order information.' },
  returns: { title: 'Returns information', description: 'Review ORLA return options and the steps for requesting a return.' },
  privacy: { title: 'Privacy policy', description: 'Read how ORLA collects, uses, and protects personal information.' },
  terms: { title: 'Terms and conditions', description: 'Review the terms that apply when using the ORLA website and services.' },
  sizeGuide: { title: 'Size guide', description: 'Use the ORLA size guide to find a comfortable fit for your next piece.' },
  collection: { title: 'Shop collections', description: 'Explore considered pieces from independent labels, curated for women and men.' },
  product: { title: 'Product details', description: defaultDescription },
  seller: { title: 'Independent seller', description: 'Discover independent fashion labels and considered pieces on ORLA.' },
  notFound: { title: 'Page not found', description: 'The page you requested could not be found.' }
}

const emptyPageSettings = () => ({
  title: '',
  description: '',
  keywords: '',
  socialImage: '',
  canonicalPath: '',
  noIndex: false,
  noFollow: false
})

const getDefaultSiteUrl = () => {
  if (typeof window === 'undefined') return ''

  const { hostname, protocol, port } = window.location
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1'
  if (isLocalHost && Number(port) >= 5173 && Number(port) <= 5180) {
    return `${protocol}//${hostname}:5173`
  }
  return window.location.origin
}

const normalizeSiteUrl = value => {
  const candidate = typeof value === 'string' && value.trim() ? value.trim() : getDefaultSiteUrl()
  if (!candidate) return ''

  try {
    const url = new URL(candidate)
    const localHttp = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)
    if (url.protocol !== 'https:' && !localHttp) return ''
    return url.origin
  } catch {
    return ''
  }
}

const normalizeImageUrl = (value, baseOverride) => {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const base =
      baseOverride ||
      (typeof window === 'undefined' ? 'https://orla.invalid' : window.location.origin)
    const url = new URL(value.trim(), base)
    const localHttp =
      url.protocol === 'http:' &&
      ['localhost', '127.0.0.1'].includes(url.hostname)
    if (url.protocol === 'https:' || localHttp || url.origin === base) return url.href
  } catch {
    return ''
  }

  return ''
}

const normalizePageSettings = (page, base) => ({
  title: typeof page?.title === 'string' ? page.title.slice(0, 120) : '',
  description:
    typeof page?.description === 'string' ? page.description.slice(0, 500) : '',
  keywords: typeof page?.keywords === 'string' ? page.keywords.slice(0, 500) : '',
  socialImage: normalizeImageUrl(page?.socialImage, base),
  canonicalPath:
    typeof page?.canonicalPath === 'string' &&
    /^\/(?!\/)[^?#]*$/.test(page.canonicalPath.trim())
      ? page.canonicalPath.trim()
      : '',
  noIndex: Boolean(page?.noIndex),
  noFollow: Boolean(page?.noFollow)
})

export const normalizeSeoSettings = value => {
  const pages = value?.pages || {}
  const siteUrl = normalizeSiteUrl(value?.siteUrl)
  const imageBase =
    siteUrl ||
    getDefaultSiteUrl() ||
    (typeof window === 'undefined' ? 'https://orla.invalid' : window.location.origin)
  return {
    siteUrl,
    siteName:
      typeof value?.siteName === 'string' && value.siteName.trim()
        ? value.siteName.slice(0, 100)
        : 'ORLA',
    defaultTitle:
      typeof value?.defaultTitle === 'string' && value.defaultTitle.trim()
        ? value.defaultTitle.slice(0, 120)
        : 'Independent fashion marketplace',
    titleTemplate:
      typeof value?.titleTemplate === 'string' && value.titleTemplate.trim()
        ? value.titleTemplate.slice(0, 160)
        : '{{title}} | {{siteName}}',
    description:
      typeof value?.description === 'string' && value.description.trim()
        ? value.description.slice(0, 500)
        : defaultDescription,
    keywords: typeof value?.keywords === 'string' ? value.keywords.slice(0, 500) : '',
    socialImage: normalizeImageUrl(value?.socialImage, imageBase),
    author: typeof value?.author === 'string' ? value.author.slice(0, 100) : '',
    robotsPolicy: [
      'index,follow',
      'noindex,follow',
      'index,nofollow',
      'noindex,nofollow'
    ].includes(value?.robotsPolicy)
      ? value.robotsPolicy
      : 'index,follow',
    ogLocale:
      typeof value?.ogLocale === 'string' && /^[a-z]{2}_[A-Z]{2}$/.test(value.ogLocale)
        ? value.ogLocale
        : 'en_US',
    twitterHandle:
      typeof value?.twitterHandle === 'string' ? value.twitterHandle.slice(0, 80) : '',
    twitterCreator:
      typeof value?.twitterCreator === 'string' ? value.twitterCreator.slice(0, 80) : '',
    facebookAppId:
      typeof value?.facebookAppId === 'string' && /^\d{1,32}$/.test(value.facebookAppId)
        ? value.facebookAppId
        : '',
    googleSiteVerification:
      typeof value?.googleSiteVerification === 'string'
        ? value.googleSiteVerification.slice(0, 200)
        : '',
    bingSiteVerification:
      typeof value?.bingSiteVerification === 'string'
        ? value.bingSiteVerification.slice(0, 200)
        : '',
    yandexSiteVerification:
      typeof value?.yandexSiteVerification === 'string'
        ? value.yandexSiteVerification.slice(0, 200)
        : '',
    pinterestSiteVerification:
      typeof value?.pinterestSiteVerification === 'string'
        ? value.pinterestSiteVerification.slice(0, 200)
        : '',
    pages: Object.fromEntries(
      SEO_PAGE_OPTIONS.map(page => [
        page.id,
        normalizePageSettings(pages[page.id], imageBase)
      ])
    )
  }
}

const cleanText = (value, maxLength) =>
  String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)

const cleanDescription = value =>
  cleanText(String(value || '').replace(/<[^>]*>/g, ' '), 320)

const renderTemplate = (template, values) =>
  template.replace(/\{\{([a-zA-Z]+)\}\}/g, (_match, key) => values[key] || '')

const getMeta = (attribute, key) =>
  document.head.querySelector(`meta[${attribute}="${key}"]`)

const setMeta = (attribute, key, value) => {
  const content = cleanText(value, 500)
  let meta = getMeta(attribute, key)

  if (!content) {
    meta?.remove()
    return
  }

  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute(attribute, key)
    document.head.appendChild(meta)
  }
  meta.content = content
}

const setCanonical = url => {
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = url
}

const setStructuredData = data => {
  let script = document.getElementById('site-seo-jsonld')
  if (!script) {
    script = document.createElement('script')
    script.id = 'site-seo-jsonld'
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify(data)
}

const privatePath = pathname =>
  /^\/(admin|seller|delivery|profile|order|login|register|forgot-password)(\/|$)/.test(
    pathname
  )

const safeSchemaUrl = value => {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''
  } catch {
    return ''
  }
}

export const getSeoPageId = pathname => {
  if (pathname === '/') return 'home'
  if (pathname.startsWith('/products/')) return 'product'
  if (pathname === '/collection' || pathname.startsWith('/collection/')) return 'collection'
  if (pathname.startsWith('/sellers/')) return 'seller'
  if (pathname === '/become-a-seller') return 'sell'
  if (pathname === '/become-a-delivery-partner') return 'delivery'

  const page = SEO_PAGE_OPTIONS.find(
    option => !option.path.includes(':') && !option.path.includes('*') && option.path === pathname
  )
  return page?.id || 'notFound'
}

export const buildSeoMetadata = ({
  seo: rawSeo,
  logoUrl = '',
  footer = {},
  pageId,
  pathname,
  dynamic = {}
}) => {
  const seo = normalizeSeoSettings(rawSeo)
  const page = seo.pages[pageId] || emptyPageSettings()
  const fallback = pageFallbacks[pageId] || pageFallbacks.notFound
  const titleValue = page.title || dynamic.title || fallback.title || seo.defaultTitle
  const title = page.title
    ? renderTemplate(page.title, { title: titleValue, siteName: seo.siteName })
    : renderTemplate(seo.titleTemplate, { title: titleValue, siteName: seo.siteName })
  const descriptionValue =
    page.description || dynamic.description || fallback.description || seo.description
  const description = renderTemplate(descriptionValue, {
    title: dynamic.title || titleValue,
    description: dynamic.description || '',
    siteName: seo.siteName
  })
  const keywords = page.keywords || seo.keywords
  const siteUrl =
    seo.siteUrl ||
    (typeof window === 'undefined' ? '' : window.location.origin)
  const path = pathname || (typeof window === 'undefined' ? '/' : window.location.pathname)
  const image = normalizeImageUrl(
    page.socialImage || dynamic.image || seo.socialImage || logoUrl,
    siteUrl || undefined
  )
  const canonicalPath = page.canonicalPath
    ? renderTemplate(page.canonicalPath, {
        path,
        slug: dynamic.slug || '',
        categoryPath: dynamic.categoryPath || ''
      })
    : path
  const canonicalUrl = siteUrl
    ? new URL(canonicalPath, `${siteUrl}/`).href
    : canonicalPath
  const privatePage = privatePath(path)
  const [defaultIndexing, defaultFollowing] = seo.robotsPolicy.split(',')
  const noIndex =
    privatePage ||
    pageId === 'notFound' ||
    defaultIndexing === 'noindex' ||
    page.noIndex ||
    Boolean(dynamic.noIndex)
  const noFollow = privatePage || defaultFollowing === 'nofollow' || page.noFollow
  const robots = `${noIndex ? 'noindex' : 'index'},${noFollow ? 'nofollow' : 'follow'}`
  const titleForMeta = cleanText(title || seo.defaultTitle, 120)
  const descriptionForMeta = cleanDescription(description || seo.description)
  const address = cleanText(footer.address, 500)
  const locationName = cleanText(footer.locationName, 120)
  const mapUrl = safeSchemaUrl(footer.mapUrl)
  const sameAs = Object.values(footer.socials || {}).map(safeSchemaUrl).filter(Boolean)
  const contactPoint =
    footer.contactEmail || footer.contactPhone
      ? {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          ...(footer.contactEmail ? { email: cleanText(footer.contactEmail, 254) } : {}),
          ...(footer.contactPhone ? { telephone: cleanText(footer.contactPhone, 40) } : {})
        }
      : undefined
  const location =
    locationName || address || mapUrl
      ? {
          '@type': 'Place',
          ...(locationName ? { name: locationName } : {}),
          ...(address
            ? {
                address: {
                  '@type': 'PostalAddress',
                  streetAddress: address
                }
              }
            : {}),
          ...(mapUrl ? { hasMap: mapUrl } : {})
        }
      : undefined

  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: seo.siteName,
    url: siteUrl,
    ...(image ? { logo: image } : {}),
    ...(address ? { address: { '@type': 'PostalAddress', streetAddress: address } } : {}),
    ...(location ? { location } : {}),
    ...(contactPoint ? { contactPoint } : {}),
    ...(sameAs.length ? { sameAs } : {})
  }
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: seo.siteName,
    url: siteUrl
  }
  const structuredData = [organization, website]
  if (dynamic.structuredData) structuredData.push(dynamic.structuredData)

  return {
    title: titleForMeta,
    description: descriptionForMeta,
    keywords,
    robots,
    author: seo.author,
    canonicalUrl,
    image,
    siteName: seo.siteName,
    ogLocale: seo.ogLocale,
    twitterHandle: seo.twitterHandle,
    twitterCreator: seo.twitterCreator,
    facebookAppId: seo.facebookAppId,
    googleSiteVerification: seo.googleSiteVerification,
    bingSiteVerification: seo.bingSiteVerification,
    yandexSiteVerification: seo.yandexSiteVerification,
    pinterestSiteVerification: seo.pinterestSiteVerification,
    type: dynamic.type || 'website',
    structuredData
  }
}

export const applySeoMetadata = metadataInput => {
  const metadata = buildSeoMetadata(metadataInput)

  document.title = metadata.title
  setMeta('name', 'description', metadata.description)
  setMeta('name', 'keywords', metadata.keywords)
  setMeta('name', 'robots', metadata.robots)
  setMeta('name', 'googlebot', metadata.robots)
  setMeta('name', 'author', metadata.author)
  setMeta('name', 'google-site-verification', metadata.googleSiteVerification)
  setMeta('name', 'msvalidate.01', metadata.bingSiteVerification)
  setMeta('name', 'yandex-verification', metadata.yandexSiteVerification)
  setMeta('name', 'p:domain_verify', metadata.pinterestSiteVerification)
  setMeta('property', 'og:type', metadata.type)
  setMeta('property', 'og:site_name', metadata.siteName)
  setMeta('property', 'og:locale', metadata.ogLocale)
  setMeta('property', 'fb:app_id', metadata.facebookAppId)
  setMeta('property', 'og:title', metadata.title)
  setMeta('property', 'og:description', metadata.description)
  setMeta('property', 'og:url', metadata.canonicalUrl)
  setMeta('property', 'og:image', metadata.image)
  setMeta('name', 'twitter:card', metadata.image ? 'summary_large_image' : 'summary')
  setMeta('name', 'twitter:title', metadata.title)
  setMeta('name', 'twitter:description', metadata.description)
  setMeta('name', 'twitter:image', metadata.image)
  setMeta('name', 'twitter:site', metadata.twitterHandle)
  setMeta('name', 'twitter:creator', metadata.twitterCreator)
  if (metadata.canonicalUrl) setCanonical(metadata.canonicalUrl)
  setStructuredData(metadata.structuredData)
}

export const getPageSeoFallback = pageId =>
  pageFallbacks[pageId] || pageFallbacks.notFound
