import { lazyPage } from '@shared/utils/lazyPage.js'
import { Route, Routes } from 'react-router-dom'
import DeliveryLayout from '../layouts/DeliveryLayout.jsx'
import DeliveryDashboardPage from '../pages/DeliveryDashboardPage.jsx'
import DeliveryRoute from './DeliveryRoute.jsx'

const DeliveryAssignmentsPage = lazyPage(() => import('../pages/DeliveryAssignmentsPage.jsx'))
const DeliveryAssignmentDetail = lazyPage(() => import('../pages/DeliveryAssignmentDetail.jsx'))
const DeliveryHistoryPage = lazyPage(() => import('../pages/DeliveryHistoryPage.jsx'))
const DeliveryProfilePage = lazyPage(() => import('../pages/DeliveryProfilePage.jsx'))
const DeliveryCoveragePage = lazyPage(() => import('../pages/DeliveryCoveragePage.jsx'))
const DeliveryScanPage = lazyPage(() => import('../pages/DeliveryScanPage.jsx'))
const DeliveryScanResultPage = lazyPage(() => import('../pages/DeliveryScanResultPage.jsx'))
const ComingSoonPage = lazyPage(() => import('../pages/DeliveryComingSoonPage.jsx'))

const DeliveryRoutes = () => (
  <Routes>
    <Route
      element={
        <DeliveryRoute>
          <DeliveryLayout />
        </DeliveryRoute>
      }
    >
      <Route index element={<DeliveryDashboardPage />} />
      <Route path='scan' element={<DeliveryScanPage />} />
      <Route path='scan/:orderId' element={<DeliveryScanResultPage />} />
      <Route path='assignments' element={<DeliveryAssignmentsPage filter='active' />} />
      <Route path='out-for-delivery' element={<DeliveryAssignmentsPage filter='out_for_delivery' />} />
      <Route path='history' element={<DeliveryHistoryPage />} />
      <Route path='assignments/:assignmentId' element={<DeliveryAssignmentDetail />} />
      <Route path='profile' element={<DeliveryProfilePage />} />
      <Route path='coverage' element={<DeliveryCoveragePage />} />
      <Route path='*' element={<ComingSoonPage />} />
    </Route>
  </Routes>
)

export default DeliveryRoutes
