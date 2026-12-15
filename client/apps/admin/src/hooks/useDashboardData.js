import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  getAdminDashboardStatsThunk,
  getPreviousDashboardStatsThunk,
  getSignupStatsThunk
} from '@shared/redux/thunks/admin.thunk.js'
import { selectPendingSellerCount } from '@shared/redux/slices/seller.slice.js'
import { buildRange } from '../utils/dashboard.js'
import { buildDashboardView } from '../utils/dashboardView.js'

// Everything the dashboard page needs: the selected period, the loaded data
// turned into a ready-to-draw view, and loading / error / refresh.
export const useDashboardData = () => {
  const dispatch = useDispatch()
  const admin = useSelector(state => state.admin)
  const pendingSellers = useSelector(selectPendingSellerCount)
  const [range, setRange] = useState(() => buildRange({ mode: 'days' }))

  const load = useCallback(() => {
    const { startDate, endDate, previous } = range

    dispatch(getAdminDashboardStatsThunk({ startDate, endDate }))
    dispatch(getPreviousDashboardStatsThunk({ startDate: previous.startDate, endDate: previous.endDate }))
    // One list covers this period and the one before it
    dispatch(getSignupStatsThunk({ startDate: previous.startDate, endDate }))
  }, [dispatch, range])

  useEffect(() => {
    load()
  }, [load])

  const { dashboardStats, previousStats, signups } = admin

  const view = useMemo(
    () => buildDashboardView({ range, stats: dashboardStats, previousStats, signups }),
    [range, dashboardStats, previousStats, signups]
  )

  return {
    range,
    setRange,
    view,
    pendingSellers,
    refresh: load,
    loading: admin.dashboardStatsLoading || admin.signupsLoading,
    error: admin.dashboardStatsError || admin.signupsError
  }
}
