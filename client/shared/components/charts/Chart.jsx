import useCurrency from '@shared/utils/useCurrency.js'
import { memo, useId, useState } from 'react'

const TICKS = [0, 0.25, 0.5, 0.75, 1]

// A round top value for the y axis, always divisible by 4 so the 4 grid steps look clean
const getTop = (max, isCount) => {
  if (max <= 0) return isCount ? 4 : 1
  if (isCount) return Math.max(4, Math.ceil(max / 4) * 4)

  const power = 10 ** Math.floor(Math.log10(max))
  const first = max / power
  const nice = first <= 1 ? 1 : first <= 2 ? 2 : first <= 4 ? 4 : first <= 8 ? 8 : 10

  return nice * power
}

// One chart for both styles: type 'area' (line with soft fill) or 'bar'.
// points: [{ label, fullLabel, ...numbers }], field: which number to draw.
// unit: how many stored units make one shown unit (8500 paise = $1), so the axis rounds in dollars.
// color: a text-* class, the graph is drawn in that colour.
// formatValue and formatAxis should be stable functions so the chart does not redraw for nothing.
const Chart = ({
  points,
  field,
  label,
  type = 'area',
  color = 'text-clay',
  isCount = false,
  unit = 1,
  formatValue,
  formatAxis
}) => {
  useCurrency() // draw the prices again when the currency changes
  const [hover, setHover] = useState(null)
  const gradientId = `fill-${useId().replace(/:/g, '')}`

  const count = points.length
  const values = points.map(point => point[field])
  const top = getTop(Math.max(0, ...values) / unit, isCount) * unit
  const isEmpty = values.every(value => value === 0)

  // The animations play again whenever the numbers change
  const signature = values.join(',')
  const barDelay = Math.min(30, 700 / count)

  const x = index => ((index + 0.5) / count) * 100
  const y = value => 100 - (value / top) * 100

  const line = values.map((value, index) => `${index ? 'L' : 'M'}${x(index)},${y(value)}`).join(' ')
  const area = `${line} L${x(count - 1)},100 L${x(0)},100 Z`

  // Show at most about 8 labels under the chart
  const labelStep = count <= 12 ? 1 : Math.ceil(count / 8)

  const hovered = hover === null ? null : points[hover]
  const tooltipLeft = hover === null ? 0 : Math.min(86, Math.max(14, x(hover)))

  return (
    <div className='flex gap-3' role='group' aria-label={label}>
      <div className='relative h-64 w-12 shrink-0 text-[11px] text-ink-soft'>
        {TICKS.map(tick => (
          <span
            key={tick}
            className='absolute right-0 -translate-y-1/2 tabular-nums'
            style={{ top: `${100 - tick * 100}%` }}
          >
            {formatAxis(top * tick)}
          </span>
        ))}
      </div>

      <div className='min-w-0 flex-1'>
        <div className={`relative h-64 ${color}`}>
          {TICKS.map(tick => (
            <span
              key={tick}
              className={`absolute inset-x-0 border-t ${tick === 0 ? 'border-ink/20' : 'border-dashed border-line'}`}
              style={{ top: `${100 - tick * 100}%` }}
            />
          ))}

          {type === 'area' && !isEmpty && (
            <svg
              key={`line-${signature}`}
              viewBox='0 0 100 100'
              preserveAspectRatio='none'
              aria-hidden='true'
              className='dash-wipe absolute inset-0 size-full'
            >
              <defs>
                <linearGradient id={gradientId} x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='0%' stopColor='currentColor' stopOpacity='0.28' />
                  <stop offset='100%' stopColor='currentColor' stopOpacity='0' />
                </linearGradient>
              </defs>
              <path d={area} fill={`url(#${gradientId})`} />
              <path
                d={line}
                fill='none'
                stroke='currentColor'
                strokeWidth='2.5'
                strokeLinejoin='round'
                strokeLinecap='round'
                vectorEffect='non-scaling-stroke'
              />
            </svg>
          )}

          <div key={`columns-${signature}`} className='absolute inset-0 flex' onMouseLeave={() => setHover(null)}>
            {points.map((point, index) => (
              <div
                key={point.fullLabel}
                tabIndex={0}
                aria-label={`${point.fullLabel}: ${formatValue(values[index])}`}
                onMouseEnter={() => setHover(index)}
                onFocus={() => setHover(index)}
                onBlur={() => setHover(null)}
                className='group relative flex-1 outline-none hover:bg-ink/[0.04] focus-visible:bg-ink/[0.06]'
              >
                {type === 'bar' && (
                  <div className='flex h-full items-end px-[3px]'>
                    <div
                      className='dash-grow-y w-full rounded-t-sm bg-current opacity-75 transition-opacity group-hover:opacity-100'
                      style={{
                        height: `${values[index] > 0 ? Math.max(2, (values[index] / top) * 100) : 0}%`,
                        '--delay': `${index * barDelay}ms`
                      }}
                    />
                  </div>
                )}

                {type === 'area' && (
                  <span
                    className='absolute left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 scale-50 rounded-full border-2 border-current bg-white opacity-0 shadow-sm transition-all duration-150 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100'
                    style={{ top: `${y(values[index])}%` }}
                  />
                )}
              </div>
            ))}
          </div>

          {hovered && (
            <div
              className='pointer-events-none absolute top-1 z-10 -translate-x-1/2 bg-ink px-3 py-2 text-xs text-ivory shadow-lg'
              style={{ left: `${tooltipLeft}%` }}
            >
              <p className='whitespace-nowrap text-ivory/70'>{hovered.fullLabel}</p>
              <p className='mt-0.5 whitespace-nowrap font-semibold'>{formatValue(hovered[field])}</p>
            </div>
          )}

          {isEmpty && (
            <p className='pointer-events-none absolute inset-0 grid place-items-center text-sm text-ink-soft'>
              Nothing to show in this period
            </p>
          )}
        </div>

        <div className='mt-2 flex overflow-x-clip'>
          {points.map((point, index) => (
            <span
              key={point.fullLabel}
              className={`flex min-w-0 flex-1 ${index ? 'justify-center' : 'justify-start'} whitespace-nowrap text-[11px] text-ink-soft ${
                index % (labelStep * 2) === 0 ? '' : 'max-sm:invisible'
              }`}
            >
              {index % labelStep === 0 ? point.label : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export default memo(Chart)
