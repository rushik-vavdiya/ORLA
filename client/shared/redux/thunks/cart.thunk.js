import { createAsyncThunk } from '@reduxjs/toolkit'
import {
  addToCart,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem
} from '../../api/cart.api.js'
import {
  addGuestCartItem,
  clearGuestCart,
  getGuestCartMergeItems,
  readGuestCart,
  removeGuestCartItem,
  updateGuestCartItem
} from '../../utils/guestCart.js'

const getErrorMessage = error =>
  error.response?.data?.message || error.message || 'Request failed'

const isGuest = getState => !getState().auth.user

export const getCartThunk = createAsyncThunk(
  'cart/getCart',
  async (_, { rejectWithValue, getState }) => {
    try {
      if (isGuest(getState)) return readGuestCart()

      const response = await getCart()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  },
  {
    condition: (_, { getState }) => !getState().cart.loading
  }
)

export const addToCartThunk = createAsyncThunk(
  'cart/addItem',
  async (item, { rejectWithValue, getState }) => {
    try {
      if (isGuest(getState)) return addGuestCartItem(item)

      const response = await addToCart({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity
      })
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const updateCartItemThunk = createAsyncThunk(
  'cart/updateItem',
  async ({ itemId, quantity }, { rejectWithValue, getState }) => {
    try {
      if (isGuest(getState)) return updateGuestCartItem(itemId, quantity)

      const response = await updateCartItem(itemId, quantity)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const removeCartItemThunk = createAsyncThunk(
  'cart/removeItem',
  async (itemId, { rejectWithValue, getState }) => {
    try {
      if (isGuest(getState)) return removeGuestCartItem(itemId)

      const response = await removeCartItem(itemId)
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

export const clearCartThunk = createAsyncThunk(
  'cart/clear',
  async (_, { rejectWithValue, getState }) => {
    try {
      if (isGuest(getState)) return clearGuestCart()

      const response = await clearCart()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)

/** Move local guest lines into the signed-in server cart, then load it. */
export const mergeGuestCartThunk = createAsyncThunk(
  'cart/mergeGuest',
  async (_, { rejectWithValue, getState }) => {
    try {
      if (isGuest(getState)) return readGuestCart()

      const guestItems = getGuestCartMergeItems()

      for (const item of guestItems) {
        try {
          await addToCart(item)
        } catch {
          // Skip lines that are no longer purchasable; continue merging the rest
        }
      }

      clearGuestCart()
      const response = await getCart()
      return response.data.data
    } catch (error) {
      return rejectWithValue(getErrorMessage(error))
    }
  }
)
