import { FiArrowDownRight, FiArrowUpRight, FiMinus } from 'react-icons/fi'

// Up or down percent compared with the previous period.
// Nothing is shown until the previous period has loaded.
const TrendBadge = ({ current, previous }) => {
  if (previous == null || (previous === 0 && current === 0)) return null

  if (previous === 0) {
    return <span className='rounded-full bg-ok/10 px-2 py-0.5 text-xs font-semibold text-ok'>New</span>
  }

  const change = ((current - previous) / previous) * 100
  const isFlat = Math.abs(change) < 0.05
  const isUp = change > 0

  const Icon = isFlat ? FiMinus : isUp ? FiArrowUpRight : FiArrowDownRight
  const tone = isFlat ? 'bg-stone text-ink-soft' : isUp ? 'bg-ok/10 text-ok' : 'bg-bad/10 text-bad'
  const text = Math.abs(change) >= 1000 ? '999%+' : `${Math.abs(change).toFixed(1)}%`

  return (
    <span
      title='Compared with the previous period'
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}
    >
      <Icon aria-hidden='true' className='size-3.5' />
      {text}
      <span className='sr-only'>{isFlat ? 'unchanged' : isUp ? 'up' : 'down'} compared with the previous period</span>
    </span>
  )
}

export default TrendBadge
