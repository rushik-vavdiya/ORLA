import { Api } from './client.js'

/** City area / locality list with PIN (server → India Post data). */
export const getCityAreas = async (params, { signal } = {}) => {
  const response = await Api.get('/locations/areas', {
    params,
    signal,
    skipAuthRefresh: true
  })
  return Array.isArray(response.data?.data) ? response.data.data : []
}
