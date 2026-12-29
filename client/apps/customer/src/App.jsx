import Loader from '@shared/components/common/Loader.jsx'
import { Suspense } from 'react'
import { lazyPage } from '@shared/utils/lazyPage.js'
import { Navigate, Route, Routes } from 'react-router-dom'
import CurrencySwitcher from '@shared/components/common/CurrencySwitcher.jsx'
import useCurrency from '@shared/utils/useCurrency.js'
import LeaveApp from '@shared/components/common/LeaveApp.jsx'
import ScrollToTop from '@shared/components/common/ScrollToTop.jsx'
import CartInitializer from './components/cart/CartInitializer.jsx'
import { Toaster } from 'react-hot-toast'
import AuthModal from './components/auth/AuthModal.jsx'
import AuthRedirect from './components/auth/AuthRedirect.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import WishlistInitializer from './components/wishlist/WishlistInitializer.jsx'
import { SiteBrandingProvider } from '@shared/providers/SiteBrandingProvider.jsx'
import SiteSeoController from '@shared/components/seo/SiteSeoController.jsx'
import Collection from './pages/store/Collection.jsx'
import Home from './pages/store/Home.jsx'

// Home and the collection load straight away; other pages load when opened
const Addresses = lazyPage(() => import('./pages/account/Addresses.jsx'), { preload: false })
const ProfileDetails = lazyPage(() => import('./pages/account/ProfileDetails.jsx'), { preload: false })
const ProfileOverview = lazyPage(() => import('./pages/account/ProfileOverview.jsx'), { preload: false })
const MyReviews = lazyPage(() => import('./pages/account/MyReviews.jsx'), { preload: false })
const NotFoundPage = lazyPage(() => import('./pages/store/NotFound.jsx'))
const ProductPage = lazyPage(() => import('./pages/store/Product.jsx'))
const Orders = lazyPage(() => import('./pages/account/Orders.jsx'), { preload: false })
const OrderDetail = lazyPage(() => import('./pages/account/OrderDetail.jsx'), { preload: false })
const Payments = lazyPage(() => import('./pages/account/Payments.jsx'), { preload: false })
const Security = lazyPage(() => import('./pages/account/Security.jsx'), { preload: false })
const Following = lazyPage(() => import('./pages/account/Following.jsx'), { preload: false })
const ProfilePage = lazyPage(() => import('./pages/account/Profile.jsx'), { preload: false })
const DeliverWithOrla = lazyPage(() => import('./pages/info/DeliverWithOrla.jsx'), { preload: false })
const SellOnOrla = lazyPage(() => import('./pages/info/SellOnOrla.jsx'), { preload: false })
const PlaceOrder = lazyPage(() => import('./pages/account/PlaceOrder.jsx'), { preload: false })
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
        {/* Login, sign-up, email code and password reset: one popup (?auth=login) */}
        <AuthModal />
        <Toaster position='top-center' toastOptions={{ style: { borderRadius: 0, fontSize: 14 } }} />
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
          <Route path='/login' element={<AuthRedirect view='login' />} />
          <Route path='/forgot-password' element={<AuthRedirect view='forgot' />} />
          <Route path='/register' element={<AuthRedirect view='register' />} />
          <Route path='*' element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </>
    </SiteBrandingProvider>
  )
}

export default App
