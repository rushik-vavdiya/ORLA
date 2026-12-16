import {
  createSlice
} from '@reduxjs/toolkit'
import {
  getAllCategoriesThunk,
  createCategoryThunk,
  updateCategoryThunk,
  deleteCategoryThunk,
  uploadCategoryImageThunk,
  deleteCategoryImageThunk
} from '../thunks/category.thunk.js'

const initialState = {
  categories: [],
  category: null,
  loading: false,
  error: null
}

// Put the updated category back into the list
const replaceCategory = (state, action) => {
  const index = state.categories.findIndex(
    category => category._id === action.payload._id
  )
  if (index !== -1) {
    state.categories[index] = action.payload
  }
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

      // Errors and progress for delete and images are shown where they happen
      .addCase(deleteCategoryThunk.fulfilled, (state, action) => {
        state.categories = state.categories.filter(
          category => category._id !== action.payload
        )
      })
      .addCase(uploadCategoryImageThunk.fulfilled, replaceCategory)
      .addCase(deleteCategoryImageThunk.fulfilled, replaceCategory)
  }
})

export default categorySlice.reducer
