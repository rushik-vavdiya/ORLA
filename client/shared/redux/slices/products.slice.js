import { createSlice } from '@reduxjs/toolkit'
import {
  addProductImageThunk,
  createProductThunk,
  deleteProductThunk,
  getAllProductsThunk,
  getProductByIdThunk,
  getSellerProductByIdThunk,
  getSellerProductsThunk,
  publishProductThunk,
  updateProductThunk
} from '../thunks/products.thunk.js'

const initialState = {
  products: [],
  product: null,
  pagination: null,
  loading: false,
  error: null,
}

const getProductId = product => product?._id ?? product?.id

const updateProductInState = (state, updatedProduct) => {
  const productId = getProductId(updatedProduct)
  const index = state.products.findIndex(
    product => getProductId(product) === productId
  )

  if (index !== -1) {
    state.products[index] = updatedProduct
  }

  if (getProductId(state.product) === productId) {
    state.product = updatedProduct
  }
}

const productSlice = createSlice({
  name: 'product',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getAllProductsThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getAllProductsThunk.fulfilled, (state, action) => {
        state.loading = false
        state.products = action.payload.products
        state.pagination = action.payload.pagination
      })
      .addCase(getAllProductsThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getProductByIdThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getProductByIdThunk.fulfilled, (state, action) => {
        state.loading = false
        state.product = action.payload
      })
      .addCase(getProductByIdThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getSellerProductsThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getSellerProductsThunk.fulfilled, (state, action) => {
        state.loading = false
        state.products = action.payload.products
        state.pagination = action.payload.pagination
      })
      .addCase(getSellerProductsThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getSellerProductByIdThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getSellerProductByIdThunk.fulfilled, (state, action) => {
        state.loading = false
        state.product = action.payload
      })
      .addCase(getSellerProductByIdThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createProductThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(createProductThunk.fulfilled, (state, action) => {
        state.loading = false
        state.products.push(action.payload)
      })
      .addCase(createProductThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateProductThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(updateProductThunk.fulfilled, (state, action) => {
        state.loading = false
        updateProductInState(state, action.payload)
      })
      .addCase(updateProductThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(publishProductThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(publishProductThunk.fulfilled, (state, action) => {
        state.loading = false
        updateProductInState(state, action.payload)
      })
      .addCase(publishProductThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(addProductImageThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(addProductImageThunk.fulfilled, (state, action) => {
        state.loading = false
        const productId = action.meta.arg.id
        const product = state.products.find(
          item => getProductId(item) === productId
        )

        if (product) {
          product.images = action.payload
        }

        if (getProductId(state.product) === productId) {
          state.product.images = action.payload
        }
      })
      .addCase(addProductImageThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(deleteProductThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteProductThunk.fulfilled, (state, action) => {
        state.loading = false
        state.products = state.products.filter(
          product => getProductId(product) !== action.payload
        )

        if (getProductId(state.product) === action.payload) {
          state.product = null
        }
      })
      .addCase(deleteProductThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export default productSlice.reducer