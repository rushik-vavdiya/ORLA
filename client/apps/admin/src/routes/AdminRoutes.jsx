import { Route, Routes } from 'react-router-dom'
import AdminChats from '../pages/AdminChats.jsx'
import GetAllCategories from '../pages/GetAllCategories.jsx'
import GetAllReviews from '../pages/GetAllReviews.jsx'
import GetAllSellers from '../pages/GetAllSellers.jsx'
import GetAllUsers from '../pages/GetAllUsers.jsx'
import GetAllContacts from '../pages/GetAllContacts.jsx'
import GetAllNewsletterSignups from '../pages/GetAllNewsletterSignups.jsx'
import AdminLayout from '../layouts/AdminLayout.jsx'
import ComingSoonPage from '../pages/AdminComingSoonPage.jsx'
import DashboardPage from '../pages/AdminDashboardPage.jsx'
import AdminOrdersPage from '../pages/AdminOrdersPage.jsx'
import AdminRoute from './AdminRoute.jsx'

// Everything under /admin. Add a page: create it in ./pages, add a <Route>
// below, and add its link to ./config/navigation.js.
const AdminRoutes = () => (
  <Routes>
    <Route
      element={
        <AdminRoute>
          <AdminLayout />
        </AdminRoute>
      }
    >
      <Route index element={<DashboardPage />} />
      <Route path='orders' element={<AdminOrdersPage />} />
      <Route path='chats' element={<AdminChats />} />
      <Route path='categories' element={<GetAllCategories />} />
      <Route path='customers' element={<GetAllUsers />} />
      <Route path='reviews' element={<GetAllReviews />} />
      <Route path='contacts' element={<GetAllContacts />} />
      <Route path='newsletter' element={<GetAllNewsletterSignups />} />
      <Route path='sellers' element={<GetAllSellers />} />
      <Route path='*' element={<ComingSoonPage />} />
    </Route>
  </Routes>
)

export default AdminRoutes
