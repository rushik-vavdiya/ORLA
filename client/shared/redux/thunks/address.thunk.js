import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  createAddress,
  deleteAddress,
  getAddresses,
  updateAddress
} from '../../api/address.api.js'

// Shows the first field problem, e.g. "postalCode: String must contain at least 3 characters"
const getErrorMessage = error => {
  const data = error.response?.data
  const first = data?.errors?.[0]

  if (first) return first.field ? `${first.field}: ${first.message}` : first.message

  return data?.message || error.message || 'Request failed'
}

// Every change returns the fresh list, so the default flags are always right
const withFreshList = (type, request) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      await request(arg)
      const response = await getAddresses()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  })

export const getAddressesThunk = createAsyncThunk(
  'address/getAddresses',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getAddresses()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const createAddressThunk = withFreshList('address/create', createAddress)

export const updateAddressThunk = withFreshList(
  'address/update',
  ({ addressId, data }) => updateAddress(addressId, data)
)

export const deleteAddressThunk = withFreshList('address/delete', deleteAddress)
