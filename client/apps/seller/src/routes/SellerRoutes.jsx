import { Route, Routes } from 'react-router-dom'
import GetAllOrders from '../pages/GetAllOrders.jsx'
import GetAllProducts from '../pages/GetAllProducts.jsx'
import SellerFollowersPage from '../pages/SellerFollowersPage.jsx'
import SellerReviewsPage from '../pages/SellerReviewsPage.jsx'
import InventoryManagement from '../pages/InventoryManagement.jsx'
import ProductForm from '../pages/ProductForm.jsx'
import ProductVariants from '../pages/ProductVariants.jsx'
import SellerLayout from '../layouts/SellerLayout.jsx'
import ComingSoonPage from '../pages/SellerComingSoonPage.jsx'
import DashboardPage from '../pages/SellerDashboardPage.jsx'
import SellerRoute from './SellerRoute.jsx'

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
