import { createSlice } from '@reduxjs/toolkit'
import {
  addColorImageThunk,
  addVariantImageThunk,
  createVariantThunk,
  deleteColorImageThunk,
  deleteVariantImageThunk,
  deleteVariantThunk,
  getVariantsThunk,
  updateVariantThunk
} from '../thunks/variants.thunk.js'

const initialState = {
  variants: [],
  loading: false,
  error: null
}

// Only the photos change, so the rest of the row (and any unsaved typing) stays
const setImages = (state, action) => {
  const variant = state.variants.find(item => item._id === action.payload.id)
  if (variant) variant.images = action.payload.images
}

// A color photo changed: update the photos of every variant of that color
const setManyImages = (state, action) => {
  for (const { id, images } of action.payload) {
    const variant = state.variants.find(item => item._id === id)
    if (variant) variant.images = images
  }
}

const variantSlice = createSlice({
  name: 'variants',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(addVariantImageThunk.fulfilled, setImages)
      .addCase(deleteVariantImageThunk.fulfilled, setImages)
      .addCase(addColorImageThunk.fulfilled, setManyImages)
      .addCase(deleteColorImageThunk.fulfilled, setManyImages)
      .addCase(getVariantsThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(getVariantsThunk.fulfilled, (state, action) => {
        state.loading = false
        state.variants = action.payload
      })
      .addCase(getVariantsThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createVariantThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(createVariantThunk.fulfilled, (state, action) => {
        state.loading = false
        state.variants.push(action.payload)
      })
      .addCase(createVariantThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(updateVariantThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(updateVariantThunk.fulfilled, (state, action) => {
        state.loading = false
        const index = state.variants.findIndex(variant => variant._id === action.payload._id)

        if (index !== -1) {
          state.variants[index] = action.payload
        }
      })
      .addCase(updateVariantThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(deleteVariantThunk.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(deleteVariantThunk.fulfilled, (state, action) => {
        state.loading = false
        state.variants = state.variants.filter(variant => variant._id !== action.payload)
      })
      .addCase(deleteVariantThunk.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export default variantSlice.reducer
