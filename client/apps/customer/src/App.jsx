import Loader from '@shared/components/common/Loader.jsx'
import { Suspense } from 'react'
import { lazyPage } from '@shared/utils/lazyPage.js'
import { Navigate, Route, Routes } from 'react-router-dom'
import CurrencySwitcher from '@shared/components/common/CurrencySwitcher.jsx'
import useCurrency from '@shared/utils/useCurrency.js'
import LeaveApp from '@shared/components/common/LeaveApp.jsx'
import ScrollToTop from '@shared/components/common/ScrollToTop.jsx'
import CartInitializer from './components/cart/CartInitializer.jsx'
import GuestRoute from './routes/GuestRoute.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import WishlistInitializer from './components/wishlist/WishlistInitializer.jsx'
import { SiteBrandingProvider } from '@shared/providers/SiteBrandingProvider.jsx'
import SiteSeoController from '@shared/components/seo/SiteSeoController.jsx'
import Collection from './pages/store/Collection.jsx'
import Home from './pages/store/Home.jsx'

// Home and the collection load straight away; other pages load when opened
const Addresses = lazyPage(() => import('./pages/account/Addresses.jsx'))
const ProfileDetails = lazyPage(() => import('./pages/account/ProfileDetails.jsx'))
const ProfileOverview = lazyPage(() => import('./pages/account/ProfileOverview.jsx'))
const MyReviews = lazyPage(() => import('./pages/account/MyReviews.jsx'))
const LoginPage = lazyPage(() => import('./pages/account/Login.jsx'))
const ForgotPasswordPage = lazyPage(() => import('./pages/account/ForgotPassword.jsx'))
const NotFoundPage = lazyPage(() => import('./pages/store/NotFound.jsx'))
const ProductPage = lazyPage(() => import('./pages/store/Product.jsx'))
const Orders = lazyPage(() => import('./pages/account/Orders.jsx'))
const OrderDetail = lazyPage(() => import('./pages/account/OrderDetail.jsx'))
const Payments = lazyPage(() => import('./pages/account/Payments.jsx'))
const Security = lazyPage(() => import('./pages/account/Security.jsx'))
const Following = lazyPage(() => import('./pages/account/Following.jsx'))
const ProfilePage = lazyPage(() => import('./pages/account/Profile.jsx'))
const RegisterPage = lazyPage(() => import('./pages/account/Register.jsx'))
const DeliverWithOrla = lazyPage(() => import('./pages/info/DeliverWithOrla.jsx'))
const SellOnOrla = lazyPage(() => import('./pages/info/SellOnOrla.jsx'))
const PlaceOrder = lazyPage(() => import('./pages/account/PlaceOrder.jsx'))
const AboutPage = lazyPage(() => import('./pages/info/About.jsx'))
const FaqPage = lazyPage(() => import('./pages/info/Faq.jsx'))
const ContactPage = lazyPage(() => import('./pages/info/Contact.jsx'))
const SellerStorefront = lazyPage(() => import('./pages/store/SellerStorefront.jsx'))
const SizeGuide = lazyPage(() => import('./pages/info/SizeGuide.jsx'))
const Policy = lazyPage(() => import('./pages/info/Policy.jsx'))

const App = () => {
  // A new currency draws the whole app again, so every price updates in place
  useCurrency()

  return (
    <SiteBrandingProvider>
      <>
        <SiteSeoController />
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
          <Route path='/deliver-with-orla' element={<DeliverWithOrla />} />
          <Route path='/sell-on-orla' element={<SellOnOrla />} />
          <Route path='/sellers/:storeSlug' element={<SellerStorefront />} />
          <Route path='/shipping' element={<Policy pageKey='shipping' />} />
          <Route path='/returns' element={<Policy pageKey='returns' />} />
          <Route path='/size-guide' element={<SizeGuide />} />
          <Route path='/privacy' element={<Policy pageKey='privacy' />} />
          <Route path='/terms' element={<Policy pageKey='terms' />} />
          <Route path='/order' element={<PlaceOrder />} />
          <Route path='/become-a-seller' element={<Navigate to='/sell-on-orla#apply' replace />} />
          <Route
            path='/become-a-delivery-partner'
            element={<Navigate to='/deliver-with-orla#apply' replace />}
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
            <Route path='payments' element={<Payments />} />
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
            path='/forgot-password'
            element={
              <GuestRoute>
                <ForgotPasswordPage />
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
    </SiteBrandingProvider>
  )
}

export default App
