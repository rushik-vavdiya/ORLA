import { configureStore } from '@reduxjs/toolkit'
import addressReducer from './slices/address.slice.js'
import adminReducer from './slices/admin.slice.js'
import authReducer from './slices/auth.slice.js'
import cartReducer from './slices/cart.slice.js'
import categoryReducer from './slices/category.slice.js'
import ordersReducer from './slices/orders.slice.js'
import productsReducer from './slices/products.slice.js'
import productReviewsReducer from './slices/productReviews.slice.js'
import sellerReducer from './slices/seller.slice.js'
import deliveryReducer from './slices/delivery.slice.js'
import variantsReducer from './slices/variants.slice.js'
import websiteReviewReducer from './slices/websiteReview.slice.js'
import wishlistReducer from './slices/wishlist.slice.js'

export const store = configureStore({
  reducer: {
    address: addressReducer,
    admin: adminReducer,
    auth: authReducer,
    cart: cartReducer,
    category: categoryReducer,
    orders: ordersReducer,
    products: productsReducer,
    productReviews: productReviewsReducer,
    seller: sellerReducer,
    delivery: deliveryReducer,
    variants: variantsReducer,
    websiteReview: websiteReviewReducer,
    wishlist: wishlistReducer
  }
})
