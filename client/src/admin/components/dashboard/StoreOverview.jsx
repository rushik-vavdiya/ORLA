import { formatNumber } from '../../helpers/formatters.js'
import AnimatedNumber from './AnimatedNumber.jsx'

// Totals for the whole store, with a bar for each one
const StoreOverview = ({ items }) => {
  const largest = Math.max(1, ...items.map(item => item.value))

  return (
    <ul className='grid gap-5'>
      {items.map((item, index) => (
        <li key={item.label}>
          <div className='flex items-baseline justify-between text-sm'>
            <span className='text-ink-soft'>{item.label}</span>
            <strong className='font-display text-lg tabular-nums'>
              <AnimatedNumber value={item.value} format={formatNumber} />
            </strong>
          </div>
          <div className='mt-2 h-1.5 overflow-hidden bg-stone'>
            <div
              key={item.value}
              className='dash-grow-x h-full bg-clay'
              style={{ width: `${(item.value / largest) * 100}%`, '--delay': `${index * 80}ms` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default StoreOverview
