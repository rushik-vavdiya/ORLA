import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import AdminLayout from '../layouts/AdminLayout.jsx'
import DashboardPage from '../pages/AdminDashboardPage.jsx'
import AdminRoute from './AdminRoute.jsx'

// Pages load when they are first opened
const GetAllCategories = lazy(() => import('../pages/GetAllCategories.jsx'))
const GetAllReviews = lazy(() => import('../pages/GetAllReviews.jsx'))
const GetAllSellers = lazy(() => import('../pages/GetAllSellers.jsx'))
const SellerReview = lazy(() => import('../pages/SellerReview.jsx'))
const GetAllDeliveryPartners = lazy(() => import('../pages/GetAllDeliveryPartners.jsx'))
const GetAllUsers = lazy(() => import('../pages/GetAllUsers.jsx'))
const GetAllContacts = lazy(() => import('../pages/GetAllContacts.jsx'))
const GetAllNewsletterSignups = lazy(() => import('../pages/GetAllNewsletterSignups.jsx'))
const EmailTemplates = lazy(() => import('../pages/EmailTemplates.jsx'))
const EmailTemplateEditor = lazy(() => import('../pages/EmailTemplateEditor.jsx'))
const ComingSoonPage = lazy(() => import('../pages/AdminComingSoonPage.jsx'))
const AdminOrdersPage = lazy(() => import('../pages/AdminOrdersPage.jsx'))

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
      <Route path='delivery' element={<GetAllDeliveryPartners />} />
      <Route path='*' element={<ComingSoonPage />} />
    </Route>
  </Routes>
)

export default AdminRoutes
