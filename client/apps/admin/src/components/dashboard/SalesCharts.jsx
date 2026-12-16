import {
  paisePerUnit,
  formatAxisCount,
  formatAxisMoney,
  formatOrders,
  formatMoney
} from '../../utils/formatters.js'
import Chart from '@shared/components/charts/Chart.jsx'
import ChartCard from './ChartCard.jsx'
import DonutChart from '@shared/components/charts/DonutChart.jsx'
import EmptyState from './EmptyState.jsx'
import SectionTitle from './SectionTitle.jsx'
import StoreOverview from './StoreOverview.jsx'

const SalesCharts = ({ view }) => (
  <section aria-labelledby='sales-heading'>
    <SectionTitle id='sales-heading' title='Sales' description='Orders and the money they bring in' />

    <div className='grid gap-6 xl:grid-cols-3'>
      <ChartCard className='xl:col-span-2' index={0} title='Order value' subtitle={`Money from orders · ${view.label}`}>
        <Chart
          points={view.points}
          field='value'
          label='Order value over time'
          unit={paisePerUnit()}
          formatValue={formatMoney}
          formatAxis={formatAxisMoney}
        />
      </ChartCard>

      <ChartCard index={1} title='Orders by status' subtitle='Share of all orders in the period'>
        {view.statusItems.length ? (
          <DonutChart items={view.statusItems} centerLabel='Orders' formatNote={formatMoney} />
        ) : (
          <EmptyState message='No orders in this period.' />
        )}
      </ChartCard>

      <ChartCard className='xl:col-span-2' index={2} title='Number of orders' subtitle={`Orders placed · ${view.label}`}>
        <Chart
          points={view.points}
          field='orders'
          label='Number of orders over time'
          type='bar'
          isCount
          formatValue={formatOrders}
          formatAxis={formatAxisCount}
        />
      </ChartCard>

      <ChartCard index={3} title='Store at a glance' subtitle='Everything on ORLA right now'>
        <StoreOverview items={view.store} />
      </ChartCard>
    </div>
  </section>
)

export default SalesCharts
