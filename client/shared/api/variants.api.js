import { Api, multipartConfig } from './client.js'

export const getVariants = productId =>
  Api.get('/variants', { params: { productId } })

export const createVariant = variantData =>
  Api.post('/variants', variantData)

export const updateVariant = (id, variantData) =>
  Api.patch(`/variants/${id}`, variantData)

export const deleteVariant = id => Api.delete(`/variants/${id}`)

export const addVariantImage = (id, file) => {
  const formData = new FormData()
  formData.append('image', file)

  return Api.post(`/variants/${id}/images`, formData, multipartConfig)
}

export const deleteVariantImage = (id, imageId) =>
  Api.delete(`/variants/${id}/images/${imageId}`)
