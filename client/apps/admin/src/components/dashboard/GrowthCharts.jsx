import {
  formatApplications,
  formatAxisCount,
  formatUsers
} from '../../utils/formatters.js'
import Chart from '@shared/components/charts/Chart.jsx'
import ChartCard from './ChartCard.jsx'
import DonutChart from '@shared/components/charts/DonutChart.jsx'
import EmptyState from './EmptyState.jsx'
import SectionTitle from './SectionTitle.jsx'
import SellersTicker from './SellersTicker.jsx'
import UsersTicker from './UsersTicker.jsx'

const GrowthCharts = ({ view }) => (
  <section aria-labelledby='growth-heading'>
    <SectionTitle id='growth-heading' title='Growth' description='New customers and new sellers joining ORLA' />

    <div className='grid gap-6 xl:grid-cols-3'>
      <ChartCard className='xl:col-span-2' index={0} title='New users' subtitle={`People who registered · ${view.label}`}>
        <Chart
          points={view.points}
          field='users'
          label='New users over time'
          color='text-ok'
          isCount
          formatValue={formatUsers}
          formatAxis={formatAxisCount}
        />
      </ChartCard>

      <UsersTicker />

      <ChartCard className='xl:col-span-2' index={2} title='Seller applications' subtitle={`Applications sent · ${view.label}`}>
        <Chart
          points={view.points}
          field='applications'
          label='Seller applications over time'
          type='bar'
          color='text-warn'
          isCount
          formatValue={formatApplications}
          formatAxis={formatAxisCount}
        />
      </ChartCard>

      <SellersTicker />

      <div className='grid gap-6 lg:grid-cols-2 xl:col-span-3'>
        <ChartCard index={1} title='New users by role' subtitle='Who registered in the period'>
          {view.roleItems.length ? (
            <DonutChart items={view.roleItems} centerLabel='Users' />
          ) : (
            <EmptyState message='No new users in this period.' />
          )}
        </ChartCard>

        <ChartCard index={3} title='Applications by status' subtitle='Where the applications stand'>
          {view.applicationItems.length ? (
            <DonutChart items={view.applicationItems} centerLabel='Applications' />
          ) : (
            <EmptyState message='No seller applications in this period.' />
          )}
        </ChartCard>
      </div>
    </div>
  </section>
)

export default GrowthCharts
