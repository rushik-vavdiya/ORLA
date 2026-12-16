import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  addVariantImage,
  createVariant,
  deleteVariant,
  deleteVariantImage,
  getVariants,
  updateVariant
} from '../../api/variants.api.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

export const getVariantsThunk = createAsyncThunk(
  'variants/getVariants',
  async (productId, { rejectWithValue }) => {
    try {
      const response = await getVariants(productId)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const createVariantThunk = createAsyncThunk(
  'variants/createVariant',
  async (variantData, { rejectWithValue }) => {
    try {
      const response = await createVariant(variantData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const updateVariantThunk = createAsyncThunk(
  'variants/updateVariant',
  async ({ id, variantData }, { rejectWithValue }) => {
    try {
      const response = await updateVariant(id, variantData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const deleteVariantThunk = createAsyncThunk(
  'variants/deleteVariant',
  async (id, { rejectWithValue }) => {
    try {
      await deleteVariant(id)
      return id
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

// Both return the variant's full, updated list of images
export const addVariantImageThunk = createAsyncThunk(
  'variants/addImage',
  async ({ id, file }, { rejectWithValue }) => {
    try {
      const response = await addVariantImage(id, file)
      return { id, images: response.data.data }
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const deleteVariantImageThunk = createAsyncThunk(
  'variants/deleteImage',
  async ({ id, imageId }, { rejectWithValue }) => {
    try {
      const response = await deleteVariantImage(id, imageId)
      return { id, images: response.data.data }
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
