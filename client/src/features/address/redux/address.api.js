import { Api } from '../../../app/api.js'

export const getAddresses = () => Api.get('/addresses')

export const createAddress = data => Api.post('/addresses', data)

export const updateAddress = (addressId, data) =>
  Api.patch(`/addresses/${addressId}`, data)

export const deleteAddress = addressId => Api.delete(`/addresses/${addressId}`)
