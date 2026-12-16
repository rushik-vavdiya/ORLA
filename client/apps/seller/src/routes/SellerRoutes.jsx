import { lazyPage } from '@shared/utils/lazyPage.js'
import { Route, Routes } from 'react-router-dom'
import SellerLayout from '../layouts/SellerLayout.jsx'
import DashboardPage from '../pages/SellerDashboardPage.jsx'
import SellerRoute from './SellerRoute.jsx'

// Pages load when they are first opened
const GetAllOrders = lazyPage(() => import('../pages/GetAllOrders.jsx'))
const SellerOrderDetail = lazyPage(() => import('../pages/SellerOrderDetail.jsx'))
const GetAllProducts = lazyPage(() => import('../pages/GetAllProducts.jsx'))
const SellerFollowersPage = lazyPage(() => import('../pages/SellerFollowersPage.jsx'))
const SellerReviewsPage = lazyPage(() => import('../pages/SellerReviewsPage.jsx'))
const InventoryManagement = lazyPage(() => import('../pages/InventoryManagement.jsx'))
const ProductForm = lazyPage(() => import('../pages/ProductForm.jsx'))
const ProductVariants = lazyPage(() => import('../pages/ProductVariants.jsx'))
const ComingSoonPage = lazyPage(() => import('../pages/SellerComingSoonPage.jsx'))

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
