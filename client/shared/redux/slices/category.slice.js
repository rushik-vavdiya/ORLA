import { createSlice } from '@reduxjs/toolkit'
import {
  getAllCategoriesThunk,
  getCategoryByIdThunk,
  createCategoryThunk,
  updateCategoryThunk,
  deleteCategoryThunk
} from '../thunks/category.thunk.js'

const initialState = {
  categories: [],
  category: null,
  loading: false,
  error: null
}

const categorySlice = createSlice({
  name: 'category',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getAllCategoriesThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getAllCategoriesThunk.fulfilled, (state, action) => {
        state.loading = false
        state.categories = action.payload
      })
      .addCase(getAllCategoriesThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(getCategoryByIdThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getCategoryByIdThunk.fulfilled, (state, action) => {
        state.loading = false
        state.category = action.payload
      })
      .addCase(getCategoryByIdThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createCategoryThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(createCategoryThunk.fulfilled, (state, action) => {
        state.loading = false
        state.categories.push(action.payload)
      })
      .addCase(createCategoryThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateCategoryThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(updateCategoryThunk.fulfilled, (state, action) => {
        state.loading = false
        const index = state.categories.findIndex(
          category => category._id === action.payload._id
        )
        if (index !== -1) {
          state.categories[index] = action.payload
        }
      })
      .addCase(updateCategoryThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(deleteCategoryThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteCategoryThunk.fulfilled, (state, action) => {
        state.loading = false
        state.categories = state.categories.filter(
          category => category.id !== action.payload.id
        )
      })
      .addCase(deleteCategoryThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export default categorySlice.reducer
