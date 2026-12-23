import { lazyPage } from '@shared/utils/lazyPage.js'
import { Route, Routes } from 'react-router-dom'
import AdminLayout from '../layouts/AdminLayout.jsx'
import DashboardPage from '../pages/AdminDashboardPage.jsx'
import AdminRoute from './AdminRoute.jsx'

// Pages load when they are first opened
const GetAllCategories = lazyPage(() => import('../pages/GetAllCategories.jsx'))
const GetAllReviews = lazyPage(() => import('../pages/GetAllReviews.jsx'))
const GetAllSellers = lazyPage(() => import('../pages/GetAllSellers.jsx'))
const SellerReview = lazyPage(() => import('../pages/SellerReview.jsx'))
const GetAllDeliveryPartners = lazyPage(() => import('../pages/GetAllDeliveryPartners.jsx'))
const GetAllUsers = lazyPage(() => import('../pages/GetAllUsers.jsx'))
const GetAllContacts = lazyPage(() => import('../pages/GetAllContacts.jsx'))
const GetAllNewsletterSignups = lazyPage(() => import('../pages/GetAllNewsletterSignups.jsx'))
const EmailTemplates = lazyPage(() => import('../pages/EmailTemplates.jsx'))
const EmailTemplateEditor = lazyPage(() => import('../pages/EmailTemplateEditor.jsx'))
const ComingSoonPage = lazyPage(() => import('../pages/AdminComingSoonPage.jsx'))
const AdminOrdersPage = lazyPage(() => import('../pages/AdminOrdersPage.jsx'))
const AdminPaymentsPage = lazyPage(() => import('../pages/AdminPaymentsPage.jsx'))
const SiteSettingsPage = lazyPage(() => import('../pages/SiteSettingsPage.jsx'))
const CrmConnectionPage = lazyPage(() => import('../pages/CrmConnectionPage.jsx'))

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
      <Route path='payments' element={<AdminPaymentsPage />} />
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
      <Route path='settings' element={<SiteSettingsPage />} />
      <Route path='crm' element={<CrmConnectionPage />} />
      <Route path='*' element={<ComingSoonPage />} />
    </Route>
  </Routes>
)

export default AdminRoutes
