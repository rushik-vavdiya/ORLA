/**
 * Asks Cloudinary or Shopify for a copy no wider than `width` pixels.
 * Any other address is returned unchanged.
 * Skips URLs that already include a transform (f_auto, w_, etc.).
 */
export const resizedImage = (url, width) => {
  if (typeof url !== 'string' || !width) return url

  if (url.includes('res.cloudinary.com/')) {
    // Already transformed — leave alone
    if (/\/image\/upload\/(?!v\d+\/)/.test(url)) return url

    return url.replace(
      /\/image\/upload\/(?=v\d+\/)/,
      `/image/upload/f_auto,q_auto,c_limit,w_${width}/`
    )
  }

  if (url.includes('cdn.shopify.com/')) {
    const resized = new URL(url)
    resized.searchParams.set('width', String(width))
    return resized.toString()
  }

  return url
}

/**
 * Builds a Cloudinary/Shopify srcSet for common card/gallery widths.
 * Returns '' when the URL cannot be resized.
 */
export const imageSrcSet = (url, widths = [360, 540, 700, 1000]) => {
  if (typeof url !== 'string') return ''

  const parts = []
  for (const width of widths) {
    const resized = resizedImage(url, width)
    if (resized && resized !== url) {
      parts.push(`${resized} ${width}w`)
    }
  }

  return parts.join(', ')
}
