import DashboardError from '../components/dashboard/DashboardError.jsx'
import DashboardFilters from '../components/dashboard/DashboardFilters.jsx'
import DashboardHeader from '../components/dashboard/DashboardHeader.jsx'
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton.jsx'
import GrowthCharts from '../components/dashboard/GrowthCharts.jsx'
import KpiGrid from '../components/dashboard/KpiGrid.jsx'
import SalesCharts from '../components/dashboard/SalesCharts.jsx'
import SecondaryStats from '../components/dashboard/SecondaryStats.jsx'
import { useDashboardData } from '../hooks/useDashboardData.js'
import { downloadDashboardCsv } from '../helpers/dashboardExport.js'

// The admin overview. Data and calculations live in useDashboardData,
// every block on the page is its own component in components/dashboard.
const DashboardPage = () => {
  const { range, setRange, view, pendingSellers, refresh, loading, error } = useDashboardData()

  return (
    <section className='mx-auto max-w-[1400px]'>
      <DashboardHeader
        label={range.label}
        loading={loading}
        canExport={Boolean(view)}
        onRefresh={refresh}
        onExport={() => downloadDashboardCsv(view.points, range.label)}
      />

      <DashboardFilters onApply={setRange} loading={loading} compareLabel={range.previous.label} />

      <p className='sr-only' role='status'>{loading ? 'Updating dashboard' : 'Dashboard is up to date'}</p>

      {error && <DashboardError message={error} onRetry={refresh} />}

      {!view && !error && <DashboardSkeleton />}

      {view && (
        <div
          aria-busy={loading}
          className={`mt-6 space-y-10 transition-opacity duration-300 ${loading ? 'opacity-60' : ''}`}
        >
          <div className='space-y-4'>
            <KpiGrid kpis={view.kpis} />
            <SecondaryStats view={view} pendingSellers={pendingSellers} />
          </div>

          <SalesCharts view={view} />
          <GrowthCharts view={view} />
        </div>
      )}
    </section>
  )
}

export default DashboardPage
