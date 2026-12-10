import { KPI_CARDS } from '../../config/dashboard.js'
import KpiCard from './KpiCard.jsx'

const KpiGrid = ({ kpis }) => (
  <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
    {KPI_CARDS.map(({ key, ...card }, index) => (
      <KpiCard key={key} {...card} data={kpis[key]} index={index} />
    ))}
  </div>
)

export default KpiGrid
