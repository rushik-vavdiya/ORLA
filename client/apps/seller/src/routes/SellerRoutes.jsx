import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import SellerLayout from '../layouts/SellerLayout.jsx'
import DashboardPage from '../pages/SellerDashboardPage.jsx'
import SellerRoute from './SellerRoute.jsx'

// Pages load when they are first opened
const GetAllOrders = lazy(() => import('../pages/GetAllOrders.jsx'))
const SellerOrderDetail = lazy(() => import('../pages/SellerOrderDetail.jsx'))
const GetAllProducts = lazy(() => import('../pages/GetAllProducts.jsx'))
const SellerFollowersPage = lazy(() => import('../pages/SellerFollowersPage.jsx'))
const SellerReviewsPage = lazy(() => import('../pages/SellerReviewsPage.jsx'))
const InventoryManagement = lazy(() => import('../pages/InventoryManagement.jsx'))
const ProductForm = lazy(() => import('../pages/ProductForm.jsx'))
const ProductVariants = lazy(() => import('../pages/ProductVariants.jsx'))
const ComingSoonPage = lazy(() => import('../pages/SellerComingSoonPage.jsx'))

// Everything under /seller. Add a page: create it in ./pages or ./components,
// add a <Route> below, and add its link to ./config/navigation.js.
const SellerRoutes = () => (
  <Routes>
    <Route
      element={
        <SellerRoute>
          <SellerLayout />
        </SellerRoute>
      }
    >
      <Route index element={<DashboardPage />} />
      <Route path='orders' element={<GetAllOrders />} />
      <Route path='orders/:orderId' element={<SellerOrderDetail />} />
      <Route path='reviews/store' element={<SellerReviewsPage type='store' />} />
      <Route path='reviews/products' element={<SellerReviewsPage type='product' />} />
      <Route path='followers' element={<SellerFollowersPage />} />
      <Route path='inventory' element={<InventoryManagement />} />
      <Route path='products' element={<GetAllProducts />} />
      <Route path='products/new' element={<ProductForm />} />
      <Route path='products/:productId/edit' element={<ProductForm />} />
      <Route path='products/:productId/variants' element={<ProductVariants />} />
      <Route path='*' element={<ComingSoonPage />} />
    </Route>
  </Routes>
)

export default SellerRoutes
