import { Route, Routes } from 'react-router-dom'
import GetAllOrders from './components/GetAllOrders.jsx'
import GetAllProducts from './components/GetAllProducts.jsx'
import ProductForm from './components/ProductForm.jsx'
import ProductVariants from './components/ProductVariants.jsx'
import SellerLayout from './layouts/SellerLayout.jsx'
import ComingSoonPage from './pages/ComingSoonPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import SellerRoute from './routes/SellerRoute.jsx'

// Everything under /seller. Add a page: create it in ./pages or ./components,
// add a <Route> below, and add its link to ./config/navigation.js.
const SellerApp = () => (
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
      <Route path='products' element={<GetAllProducts />} />
      <Route path='products/new' element={<ProductForm />} />
      <Route path='products/:productId/edit' element={<ProductForm />} />
      <Route path='products/:productId/variants' element={<ProductVariants />} />
      <Route path='*' element={<ComingSoonPage />} />
    </Route>
  </Routes>
)

export default SellerApp
