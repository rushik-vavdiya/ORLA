// TEMPORARY local preview of the profile pages with a fake API. Delete after checking.
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { store } from '@shared/redux/store.js'
import { Api } from '@shared/api/client.js'
import { refreshThunk } from '@shared/redux/thunks/auth.thunk.js'
import '@shared/styles/index.css'
import Profile from './pages/account/Profile.jsx'
import ProfileOverview from './pages/account/ProfileOverview.jsx'
import ProfileDetails from './pages/account/ProfileDetails.jsx'
import Addresses from './pages/account/Addresses.jsx'
import Security from './pages/account/Security.jsx'
import Orders from './pages/account/Orders.jsx'
import OrderDetail from './pages/account/OrderDetail.jsx'
import Payments from './pages/account/Payments.jsx'
import MyReviews from './pages/account/MyReviews.jsx'
import Following from './pages/account/Following.jsx'

const day = n => new Date(Date.now() - n * 864e5).toISOString()
const address = { _id: 'a1', label: 'home', isDefault: true, fullName: 'Sample Customer', addressLine1: '109 Sample Road', city: 'Surat', state: 'Gujarat', postalCode: '394101', country: 'India', phone: '9000000000' }
const items = [{ _id: 'i1', productName: 'Odette Garden Dress', variantName: 'Chalk / 10', quantity: 1, pricePaise: 3390000, image: '' }]
const orders = [
  { _id: 'o1', orderNumber: 'MH-1797000000000-A1B2', orderStatus: 'shipped', paymentMethod: 'cod', paymentStatus: 'pending', totalPaise: 3396000, subtotalPaise: 3390000, shippingFeePaise: 6000, createdAt: day(2), items, shippingAddress: address },
  { _id: 'o2', orderNumber: 'MH-1796000000000-C3D4', orderStatus: 'delivered', paymentMethod: 'razorpay', paymentStatus: 'paid', totalPaise: 1476000, createdAt: day(12), items: [{ ...items[0], productName: 'Tobin Merino Crew', quantity: 2 }], shippingAddress: address },
  { _id: 'o3', orderNumber: 'MH-1795000000000-E5F6', orderStatus: 'pending', paymentMethod: 'cod', paymentStatus: 'pending', totalPaise: 906000, createdAt: day(20), items, shippingAddress: address }
]
const routes = [
  ['/addresses', () => [address]],
  ['/orders/o', () => orders[0]],
  ['/orders', () => ({ orders, pagination: { totalOrders: 3, page: 1, totalPages: 1 } })],
  ['/payments/me', () => ({ payments: [{ id: 'p1', orderId: 'o2', orderNumber: orders[1].orderNumber, method: 'razorpay', status: 'paid', amountPaise: 1476000, createdAt: day(12), paidAt: day(12), razorpayPaymentId: 'pay_SAMPLE123' }], pagination: { page: 1, totalPages: 1, total: 1 } })],
  ['/reviews/mine', () => [{ _id: 'r1', rating: 5, message: 'Lovely fabric and quick delivery.', createdAt: day(5), media: [] }]],
  ['/sellers/following', () => ({ stores: [{ _id: 's1', storeName: 'Atelier Noor', storeSlug: 'atelier-noor', followerCount: 128, storeAddress: { city: 'Jaipur' } }] })],
  ['/cart', () => ({ items: [], totalItems: 2, subtotalPaise: 0 })],
  ['/wishlist', () => []]
]
Api.defaults.adapter = async config => {
  const url = config.url || ''
  const hit = routes.find(([path]) => url.includes(path))
  return { data: { data: hit ? hit[1]() : [] }, status: 200, statusText: 'OK', headers: {}, config }
}
store.dispatch({ type: refreshThunk.fulfilled.type, payload: { user: { _id: 'u1', name: 'Sample Customer', email: 'customer@example.com', role: 'seller' }, accessToken: 'x' } })

const Nav = () => { window.__go = useNavigate(); return null }
createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <MemoryRouter initialEntries={['/profile']}>
      <Nav />
      <Routes>
        <Route path='/profile' element={<Profile />}>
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
      </Routes>
    </MemoryRouter>
  </Provider>
)
