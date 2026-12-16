import Loader from '@shared/components/common/Loader.jsx'
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import CurrencySwitcher from '@shared/components/common/CurrencySwitcher.jsx'
import useCurrency from '@shared/utils/useCurrency.js'
import LeaveApp from '@shared/components/common/LeaveApp.jsx'
import ScrollToTop from '@shared/components/common/ScrollToTop.jsx'
import CartInitializer from './components/cart/CartInitializer.jsx'
import GuestRoute from './routes/GuestRoute.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import WishlistInitializer from './components/wishlist/WishlistInitializer.jsx'
import Collection from './pages/store/Collection.jsx'
import Home from './pages/store/Home.jsx'

// Home and the collection load straight away; other pages load when opened
const Addresses = lazy(() => import('./pages/account/Addresses.jsx'))
const ProfileDetails = lazy(() => import('./pages/account/ProfileDetails.jsx'))
const ProfileOverview = lazy(() => import('./pages/account/ProfileOverview.jsx'))
const MyReviews = lazy(() => import('./pages/account/MyReviews.jsx'))
const LoginPage = lazy(() => import('./pages/account/Login.jsx'))
const NotFoundPage = lazy(() => import('./pages/store/NotFound.jsx'))
const ProductPage = lazy(() => import('./pages/store/Product.jsx'))
const Orders = lazy(() => import('./pages/account/Orders.jsx'))
const OrderDetail = lazy(() => import('./pages/account/OrderDetail.jsx'))
const Security = lazy(() => import('./pages/account/Security.jsx'))
const Following = lazy(() => import('./pages/account/Following.jsx'))
const ProfilePage = lazy(() => import('./pages/account/Profile.jsx'))
const RegisterPage = lazy(() => import('./pages/account/Register.jsx'))
const SellerApplyPage = lazy(() => import('./pages/account/SellerApply.jsx'))
const DeliveryApplyPage = lazy(() => import('./pages/account/DeliveryApply.jsx'))
const PlaceOrder = lazy(() => import('./pages/account/PlaceOrder.jsx'))
const AboutPage = lazy(() => import('./pages/info/About.jsx'))
const FaqPage = lazy(() => import('./pages/info/Faq.jsx'))
const ContactPage = lazy(() => import('./pages/info/Contact.jsx'))
const SellerStorefront = lazy(() => import('./pages/store/SellerStorefront.jsx'))
const SizeGuide = lazy(() => import('./pages/info/SizeGuide.jsx'))
const Policy = lazy(() => import('./pages/info/Policy.jsx'))

const App = () => {
  // A new currency draws the whole app again, so every price updates in place
  useCurrency()

  return (
    <>
      <ScrollToTop />
      <CurrencySwitcher />
      <CartInitializer />
      <WishlistInitializer />
      <Suspense fallback={<Loader className='min-h-screen' />}>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/about' element={<AboutPage />} />
          <Route path='/faq' element={<FaqPage />} />
          <Route path='/contact' element={<ContactPage />} />
          <Route path='/sellers/:storeSlug' element={<SellerStorefront />} />
          <Route path='/shipping' element={<Policy pageKey='shipping' />} />
          <Route path='/returns' element={<Policy pageKey='returns' />} />
          <Route path='/size-guide' element={<SizeGuide />} />
          <Route path='/privacy' element={<Policy pageKey='privacy' />} />
          <Route path='/terms' element={<Policy pageKey='terms' />} />
          <Route path='/order' element={<PlaceOrder />} />
          <Route
            path='/become-a-seller'
            element={
              <ProtectedRoute>
                <SellerApplyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path='/become-a-delivery-partner'
            element={
              <ProtectedRoute>
                <DeliveryApplyPage />
              </ProtectedRoute>
            }
          />
          <Route path='/admin/*' element={<LeaveApp />} />
          <Route path='/seller/*' element={<LeaveApp />} />
          <Route path='/delivery/*' element={<LeaveApp />} />
          <Route path='/products/:slug' element={<ProductPage />} />
          {/* * = the category path, like /collection/men/bottomwear-men */}
          <Route path='/collection/*' element={<Collection />} />
          <Route
            path='/profile'
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          >
            <Route index element={<ProfileOverview />} />
            <Route path='details' element={<ProfileDetails />} />
            <Route path='orders' element={<Orders />} />
            <Route path='orders/:orderId' element={<OrderDetail />} />
            <Route path='security' element={<Security />} />
            <Route path='following' element={<Following />} />
            <Route path='addresses' element={<Addresses />} />
            <Route path='reviews' element={<MyReviews />} />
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
      </Suspense>
    </>
  )
}

export default App
