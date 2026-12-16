import { Link } from 'react-router-dom'
import { FiArrowRight } from 'react-icons/fi'
import { CARD_CLASS } from '../../config/dashboard.js'
import { formatNumber, formatMoney } from '../../utils/formatters.js'
import AnimatedNumber from './AnimatedNumber.jsx'
import TrendBadge from './TrendBadge.jsx'

const Stat = ({ label, children }) => (
  <div className='bg-white px-5 py-4'>
    <dt className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>{label}</dt>
    <dd className='mt-2 flex flex-wrap items-center gap-2 font-display text-xl font-semibold tabular-nums tracking-[-0.02em]'>
      {children}
    </dd>
  </div>
)

// A slim row of smaller numbers under the big cards
const SecondaryStats = ({ view, pendingSellers }) => (
  <div className={`dash-rise overflow-hidden ${CARD_CLASS}`} style={{ '--delay': '320ms' }}>
    <dl className='grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4'>
    <Stat label='Average order'>
      <AnimatedNumber value={view.average.value} format={formatMoney} />
      <TrendBadge current={view.average.value} previous={view.average.previous} />
    </Stat>

    <Stat label='Delivered'>
      <AnimatedNumber value={view.delivered} format={formatNumber} />
    </Stat>

    <Stat label='Cancelled or returned'>
      <AnimatedNumber value={view.cancelledOrReturned} format={formatNumber} />
    </Stat>

    <Stat label='Waiting for approval'>
      <AnimatedNumber value={pendingSellers} format={formatNumber} />
      {pendingSellers > 0 && (
        <Link
          to='/admin/sellers'
          className='inline-flex items-center gap-1 text-xs font-semibold text-clay transition-colors hover:text-ink'
        >
          Review <FiArrowRight aria-hidden='true' className='size-3.5' />
        </Link>
      )}
    </Stat>
    </dl>
  </div>
)

export default SecondaryStats
