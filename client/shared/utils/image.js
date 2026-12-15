/**
 * Asks Cloudinary or Shopify for a copy no wider than `width` pixels.
 * Any other address is returned unchanged.
 */
export const resizedImage = (url, width) => {
  if (typeof url !== 'string') return url

  // Only plain upload addresses (".../upload/v123/..."), never already transformed ones
  if (url.includes('res.cloudinary.com/')) {
    return url.replace(
      /\/image\/upload\/(?=v\d+\/)/,
      `/image/upload/f_auto,q_auto,c_limit,w_${width}/`
    )
  }

  if (url.includes('cdn.shopify.com/')) {
    const resized = new URL(url)
    resized.searchParams.set('width', width)
    return resized.toString()
  }

  return url
}
