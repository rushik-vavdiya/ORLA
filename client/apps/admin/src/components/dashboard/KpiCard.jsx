import { CARD_CLASS } from '../../config/dashboard.js'
import { formatNumber, formatMoney } from '../../utils/formatters.js'
import AnimatedNumber from './AnimatedNumber.jsx'
import Sparkline from './Sparkline.jsx'
import TrendBadge from './TrendBadge.jsx'

// One big number with its icon, trend and mini graph
const KpiCard = ({ label, icon: Icon, color, note, money = false, data, index }) => (
  <article
    className={`dash-rise group ${CARD_CLASS} p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-16px_rgba(23,22,20,0.25)]`}
    style={{ '--delay': `${index * 80}ms` }}
  >
    <div className='flex items-start justify-between gap-3'>
      <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>{label}</p>
      <span className={`grid size-9 place-items-center rounded-full bg-current/10 ${color}`}>
        <Icon aria-hidden='true' className='size-[18px]' />
      </span>
    </div>

    <p className='mt-4 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] tabular-nums'>
      <AnimatedNumber value={data.value} format={money ? formatMoney : formatNumber} />
    </p>

    <div className='mt-3 flex flex-wrap items-center gap-2'>
      <TrendBadge current={data.value} previous={data.previous} />
      <span className='text-xs text-ink-soft'>{note}</span>
    </div>

    <div className='mt-4'>
      <Sparkline values={data.spark} color={color} />
    </div>
  </article>
)

export default KpiCard
