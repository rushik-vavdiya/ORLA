import { Api } from '../../../app/api.js'

export const getVariants = productId =>
  Api.get('/variants', { params: { productId } })

export const createVariant = variantData =>
  Api.post('/variants', variantData)

export const updateVariant = (id, variantData) =>
  Api.patch(`/variants/${id}`, variantData)

export const deleteVariant = id => Api.delete(`/variants/${id}`)
