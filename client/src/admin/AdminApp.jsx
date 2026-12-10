import { Route, Routes } from 'react-router-dom'
import GetAllCategories from './components/GetAllCategories.jsx'
import GetAllReviews from './components/GetAllReviews.jsx'
import GetAllSellers from './components/GetAllSellers.jsx'
import GetAllUsers from './components/GetAllUsers.jsx'
import GetAllContacts from './components/GetAllContacts.jsx'
import GetAllNewsletterSignups from './components/GetAllNewsletterSignups.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import ComingSoonPage from './pages/ComingSoonPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import AdminRoute from './routes/AdminRoute.jsx'

// Everything under /admin. Add a page: create it in ./pages, add a <Route>
// below, and add its link to ./config/navigation.js.
const AdminApp = () => (
  <Routes>
    <Route
      element={
        <AdminRoute>
          <AdminLayout />
        </AdminRoute>
      }
    >
      <Route index element={<DashboardPage />} />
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

export default AdminApp
