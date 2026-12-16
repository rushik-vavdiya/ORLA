import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import DeliveryLayout from '../layouts/DeliveryLayout.jsx'
import DeliveryDashboardPage from '../pages/DeliveryDashboardPage.jsx'
import DeliveryRoute from './DeliveryRoute.jsx'

const DeliveryAssignmentsPage = lazy(() => import('../pages/DeliveryAssignmentsPage.jsx'))
const DeliveryAssignmentDetail = lazy(() => import('../pages/DeliveryAssignmentDetail.jsx'))
const DeliveryHistoryPage = lazy(() => import('../pages/DeliveryHistoryPage.jsx'))
const DeliveryProfilePage = lazy(() => import('../pages/DeliveryProfilePage.jsx'))
const DeliveryCoveragePage = lazy(() => import('../pages/DeliveryCoveragePage.jsx'))
const DeliveryScanPage = lazy(() => import('../pages/DeliveryScanPage.jsx'))
const DeliveryScanResultPage = lazy(() => import('../pages/DeliveryScanResultPage.jsx'))
const ComingSoonPage = lazy(() => import('../pages/DeliveryComingSoonPage.jsx'))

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
