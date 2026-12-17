import {
  createAsyncThunk
} from '@reduxjs/toolkit'
import {
  addProductImage,
  createProduct,
  changeProductStatus,
  getAllProducts,
  getSellerProductById,
  getSellerProducts,
  updateProduct
} from '../../api/products.api.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

export const getAllProductsThunk = createAsyncThunk(
  'product/getAllProducts',
  async ({ page = 1, limit = 10 } = {}, { rejectWithValue }) => {
    try {
      const response = await getAllProducts(page, limit)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const createProductThunk = createAsyncThunk(
  'product/createProduct',
  async (productData, { rejectWithValue }) => {
    try {
      const response = await createProduct(productData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const updateProductThunk = createAsyncThunk(
  'product/updateProduct',
  async ({ id, productData }, { rejectWithValue }) => {
    try {
      const response = await updateProduct(id, productData)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getSellerProductsThunk = createAsyncThunk(
  'product/getSellerProducts',
  async ({ page = 1, limit = 10, search, stock } = {}, { rejectWithValue }) => {
    try {
      const response = await getSellerProducts(page, limit, search, stock)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const getSellerProductByIdThunk = createAsyncThunk(
  'product/getSellerProductById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await getSellerProductById(id)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const changeProductStatusThunk = createAsyncThunk(
  'product/changeStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const response = await changeProductStatus(id, status)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const addProductImageThunk = createAsyncThunk(
  'product/addProductImage',
  async ({ id, file, altText = '' }, { rejectWithValue }) => {
    try {
      const response = await addProductImage(id, file, altText)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
