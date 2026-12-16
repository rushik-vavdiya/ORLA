import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import PanelLayout from '@shared/layouts/PanelLayout.jsx'
import { getSellerDashboardStatsThunk } from '@shared/redux/thunks/seller.thunk.js'
import { getDeliveryStatsThunk } from '@shared/redux/thunks/delivery.thunk.js'
import { selectPendingSellerCount } from '@shared/redux/slices/seller.slice.js'
import { selectPendingDeliveryCount } from '@shared/redux/slices/delivery.slice.js'
import AdminNotifications from '../components/AdminNotifications.jsx'
import useUnansweredContacts from '../hooks/useUnansweredContacts.js'
import { ADMIN_BASE_PATH, adminNavigation, adminNavItems } from '../config/navigation.js'

const AdminLayout = () => {
  const dispatch = useDispatch()
  // Counts shown as badges next to links (a link names its count with `badge`)
  const badges = {
    pendingSellers: useSelector(selectPendingSellerCount),
    pendingDelivery: useSelector(selectPendingDeliveryCount),
    unansweredContacts: useUnansweredContacts()
  }

  // Load the counts behind the notification badges
  useEffect(() => {
    dispatch(getSellerDashboardStatsThunk())
    dispatch(getDeliveryStatsThunk())
  }, [dispatch])

  return (
    <PanelLayout
      navigation={adminNavigation}
      navItems={adminNavItems}
      label='Admin'
      homePath={ADMIN_BASE_PATH}
      badges={badges}
      headerActions={<AdminNotifications />}
    />
  )
}

export default AdminLayout
