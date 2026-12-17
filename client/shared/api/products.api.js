import { Api, cachedGet, multipartConfig } from './client.js'

export const getAllProducts = (page = 1, limit = 10, params = {}) =>
  cachedGet('/products/all', { params: { page, limit, ...params } })

export const getProductSellers = () => cachedGet('/products/sellers')

export const getFeaturedSellerGroups = () =>
  cachedGet('/products/featured-sellers')

export const getFeaturedOffers = () => cachedGet('/products/offers')

// Newest product of every seller
export const getFeaturedProducts = () => cachedGet('/products/featured')

export const getPublicProductBySlug = slug =>
  cachedGet(`/products/public/${encodeURIComponent(slug)}`)

export const createProduct = productData =>
  Api.post('/products', productData)

export const updateProduct = (id, productData) =>
  Api.patch(`/products/${id}`, productData)

// stock: 'low' | 'out' to list only products that need restocking
export const getSellerProducts = (page = 1, limit = 10, search, stock) =>
  Api.get('/products', { params: { page, limit, search: search || undefined, stock: stock || undefined } })

export const getSellerProductById = productId =>
  Api.get(`/products/${productId}`)

export const changeProductStatus = (id, status) =>
  Api.patch(`/products/${id}/status`, { status })

export const addProductImage = (id, file, altText = '') => {
  const formData = new FormData()
  formData.append('image', file)
  formData.append('altText', altText)

  return Api.post(`/products/${id}/images`, formData, multipartConfig)
}

// One best product per seller: most ordered, most reviewed, best rated
export const getBestSellers = () => cachedGet('/products/best-sellers')
