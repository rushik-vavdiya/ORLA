import useCurrency from '@shared/utils/useCurrency.js'
import { memo, useState } from 'react'

const formatNumber = value => Math.round(value ?? 0).toLocaleString('en-IN')

// A ring split by share. items: [{ key, label, value, color, note }].
// color is a text-* class, because the ring uses currentColor.
// Hover a slice or a legend row to focus on it.
const DonutChart = ({ items, centerLabel, formatNote }) => {
  useCurrency() // draw the prices again when the currency changes
  const [active, setActive] = useState(null)

  const total = items.reduce((sum, item) => sum + item.value, 0)

  // Where each slice starts, as a percent of the ring
  const slices = []
  let start = 0

  for (const item of items) {
    if (item.value <= 0) continue
    const percent = (item.value / total) * 100
    slices.push({ ...item, percent, start })
    start += percent
  }

  const focused = slices.find(slice => slice.key === active)
  const signature = items.map(item => item.value).join(',')
  const dimmed = key => active !== null && active !== key

  return (
    <div>
      <div className='relative mx-auto size-48'>
        <svg
          key={signature} // the ring is drawn again when the numbers change
          viewBox='0 0 42 42'
          className='size-full -rotate-90'
          role='img'
          aria-label={`${centerLabel}: ${items.map(item => `${item.label} ${item.value}`).join(', ')}`}
        >
          <circle cx='21' cy='21' r='15.9155' fill='none' strokeWidth='5' className='stroke-stone' />
          {slices.map((slice, index) => (
            <circle
              key={slice.key}
              cx='21'
              cy='21'
              r='15.9155'
              fill='none'
              stroke='currentColor'
              strokeWidth={active === slice.key ? 6 : 5}
              strokeDasharray={`${Math.max(slice.percent - (slices.length > 1 ? 0.8 : 0), 0.1)} ${100 - slice.percent}`}
              strokeDashoffset={-slice.start}
              onMouseEnter={() => setActive(slice.key)}
              onMouseLeave={() => setActive(null)}
              className={`dash-ring cursor-pointer transition-[opacity,stroke-width] duration-200 ${slice.color}`}
              style={{ '--delay': `${index * 90}ms`, opacity: dimmed(slice.key) ? 0.25 : 1 }}
            />
          ))}
        </svg>

        <div className='pointer-events-none absolute inset-0 grid place-content-center text-center'>
          <p className='font-display text-3xl font-semibold tabular-nums tracking-[-0.03em]'>
            {formatNumber(focused ? focused.value : total)}
          </p>
          <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
            {focused ? `${focused.label} · ${Math.round(focused.percent)}%` : centerLabel}
          </p>
        </div>
      </div>

      <ul className='mt-6 grid gap-1'>
        {items.map((item, index) => (
          <li
            key={item.key}
            tabIndex={0}
            onMouseEnter={() => setActive(item.key)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(item.key)}
            onBlur={() => setActive(null)}
            className={`dash-rise flex items-center justify-between gap-3 px-2 py-1.5 text-sm outline-none transition-opacity hover:bg-ivory focus-visible:bg-ivory ${
              dimmed(item.key) ? 'opacity-40' : ''
            }`}
            style={{ '--delay': `${300 + index * 60}ms` }}
          >
            <span className='flex items-center gap-2.5 capitalize'>
              <span aria-hidden='true' className={`size-2.5 rounded-full bg-current ${item.color}`} />
              <span className='text-ink'>{item.label}</span>
            </span>
            <span className='text-right'>
              <strong className='tabular-nums'>{formatNumber(item.value)}</strong>
              {formatNote && item.note != null && (
                <span className='ml-2 text-xs text-ink-soft'>{formatNote(item.note)}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default memo(DonutChart)
