import { Api } from './client.js'

export const getAllProducts = (page = 1, limit = 10, params = {}) =>
  Api.get('/products/all', { params: { page, limit, ...params } })

export const getProductSellers = () => Api.get('/products/sellers')

export const getFeaturedSellerGroups = () =>
  Api.get('/products/featured-sellers')

export const getFeaturedOffers = () => Api.get('/products/offers')

// Newest product of every seller
export const getFeaturedProducts = () => Api.get('/products/featured')

export const getPublicProductBySlug = slug =>
  Api.get(`/products/public/${encodeURIComponent(slug)}`)

export const createProduct = productData =>
  Api.post('/products', productData)

export const updateProduct = (id, productData) =>
  Api.patch(`/products/${id}`, productData)

export const deleteProduct = id => Api.delete(`/products/${id}`)

export const getSellerProducts = (page = 1, limit = 10) =>
  Api.get(`/products?page=${page}&limit=${limit}`)

export const getSellerProductById = productId =>
  Api.get(`/products/${productId}`)

export const publishProduct = id =>
  Api.patch(`/products/${id}/publish`)

export const addProductImage = (id, file, altText = '') => {
  const formData = new FormData()
  formData.append('image', file)
  formData.append('altText', altText)

  return Api.post(`/products/${id}/images`, formData)
}

// One best product per seller: most ordered, most reviewed, best rated
export const getBestSellers = () => Api.get('/products/best-sellers')
