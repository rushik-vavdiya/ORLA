import { Route, Routes } from 'react-router-dom'
import GetAllCategories from '../pages/GetAllCategories.jsx'
import GetAllReviews from '../pages/GetAllReviews.jsx'
import GetAllSellers from '../pages/GetAllSellers.jsx'
import SellerReview from '../pages/SellerReview.jsx'
import GetAllUsers from '../pages/GetAllUsers.jsx'
import GetAllContacts from '../pages/GetAllContacts.jsx'
import GetAllNewsletterSignups from '../pages/GetAllNewsletterSignups.jsx'
import EmailTemplates from '../pages/EmailTemplates.jsx'
import EmailTemplateEditor from '../pages/EmailTemplateEditor.jsx'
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
      <Route path='categories' element={<GetAllCategories />} />
      <Route path='customers' element={<GetAllUsers />} />
      <Route path='reviews' element={<GetAllReviews />} />
      <Route path='contacts' element={<GetAllContacts />} />
      <Route path='newsletter' element={<GetAllNewsletterSignups />} />
      <Route path='email-templates' element={<EmailTemplates />} />
      <Route path='email-templates/new' element={<EmailTemplateEditor />} />
      <Route path='email-templates/:templateId' element={<EmailTemplateEditor />} />
      <Route path='sellers' element={<GetAllSellers />} />
      <Route path='sellers/:sellerId' element={<SellerReview />} />
      <Route path='*' element={<ComingSoonPage />} />
    </Route>
  </Routes>
)

export default AdminRoutes
