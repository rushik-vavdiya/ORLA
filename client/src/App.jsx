import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import AdminApp from './admin/AdminApp.jsx'
import SellerApp from './seller/SellerApp.jsx'
import CartInitializer from './features/cart/components/CartInitializer.jsx'
import GuestRoute from './features/auth/components/GuestRoute.jsx'
import ProtectedRoute from './features/auth/components/ProtectedRoute.jsx'
import Addresses from './features/address/components/Addresses.jsx'
import ProfileOverview from './features/profile/components/ProfileOverview.jsx'
import WishlistInitializer from './features/wishlist/components/WishlistInitializer.jsx'
import Collection from './pages/Collection.jsx'
import Home from './pages/Home.jsx'
import LoginPage from './pages/Login.jsx'
import NotFoundPage from './pages/NotFound.jsx'
import ProductPage from './pages/Product.jsx'
import ProfilePage from './pages/Profile.jsx'
import RegisterPage from './pages/Register.jsx'
import SellerApplyPage from './pages/SellerApply.jsx'
import PlaceOrder from './features/orders/components/PlaceOrder.jsx'
import AboutPage from './pages/About.jsx'
import FaqPage from './pages/Faq.jsx'
import ContactPage from './pages/Contact.jsx'
import SellerStorefront from './pages/SellerStorefront.jsx'
import HelpArticle from './pages/HelpArticle.jsx'

const ScrollToTop = () => {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView()
        return
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash])

  return null
}

const App = () => (
  <>
    <ScrollToTop />
    <CartInitializer />
    <WishlistInitializer />
    <Routes>
      <Route path='/' element={<Home />} />
      <Route path='/about' element={<AboutPage />} />
      <Route path='/faq' element={<FaqPage />} />
      <Route path='/contact' element={<ContactPage />} />
      <Route path='/sellers/:storeSlug' element={<SellerStorefront />} />
      <Route path='/shipping' element={<HelpArticle pageKey='shipping' />} />
      <Route path='/returns' element={<HelpArticle pageKey='returns' />} />
      <Route path='/size-guide' element={<HelpArticle pageKey='size-guide' />} />
      <Route path='/care-repair' element={<HelpArticle pageKey='care-repair' />} />
      <Route path='/order' element={<PlaceOrder />} />
      <Route
        path='/become-a-seller'
        element={
          <ProtectedRoute>
            <SellerApplyPage />
          </ProtectedRoute>
        }
      />
      <Route path='/admin/*' element={<AdminApp />} />
      <Route path='/seller/*' element={<SellerApp />} />
      <Route path='/products/:slug' element={<ProductPage />} />
      <Route
        path='/collection'
        element={
          <ProtectedRoute>
            <Collection />
          </ProtectedRoute>
        }
      />
      <Route
        path='/profile'
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      >
        <Route index element={<ProfileOverview />} />
        <Route path='addresses' element={<Addresses />} />
      </Route>
      <Route
        path='/login'
        element={
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        }
      />
      <Route
        path='/register'
        element={
          <GuestRoute>
            <RegisterPage />
          </GuestRoute>
        }
      />
      <Route path='*' element={<NotFoundPage />} />
    </Routes>
  </>
)

export default App
