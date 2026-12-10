import { configureStore } from '@reduxjs/toolkit'
import addressReducer from '../features/address/redux/address.slice.js'
import adminReducer from '../features/admin/redux/admin.slice.js'
import authReducer from '../features/auth/redux/auth.slice.js'
import cartReducer from '../features/cart/redux/cart.slice.js'
import categoryReducer from '../features/category/redux/category.slice.js'
import ordersReducer from '../features/orders/redux/orders.slice.js'
import productsReducer from '../features/products/redux/products.slice.js'
import productReviewsReducer from '../features/productReviews/redux/productReviews.slice.js'
import sellerReducer from '../features/seller/redux/seller.slice.js'
import variantsReducer from '../features/variants/redux/variants.slice.js'
import websiteReviewReducer from '../features/websiteReview/redux/websiteReview.slice.js'
import wishlistReducer from '../features/wishlist/redux/wishlist.slice.js'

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
    variants: variantsReducer,
    websiteReview: websiteReviewReducer,
    wishlist: wishlistReducer
  }
})
