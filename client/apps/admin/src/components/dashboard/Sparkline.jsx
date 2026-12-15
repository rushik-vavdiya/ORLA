import { useId } from 'react'

// A tiny trend line for the KPI cards
const Sparkline = ({ values, color = 'text-clay' }) => {
  const gradientId = `spark-${useId().replace(/:/g, '')}`

  if (values.length < 2) return <div className='h-10' />

  const max = Math.max(...values, 1)
  const x = index => (index / (values.length - 1)) * 100
  const y = value => 36 - (value / max) * 32

  const line = values.map((value, index) => `${index ? 'L' : 'M'}${x(index)},${y(value)}`).join(' ')
  const area = `${line} L100,40 L0,40 Z`

  return (
    <svg
      key={values.join(',')} // a new line is drawn when the numbers change
      viewBox='0 0 100 40'
      preserveAspectRatio='none'
      aria-hidden='true'
      className={`dash-wipe h-10 w-full ${color}`}
    >
      <defs>
        <linearGradient id={gradientId} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0%' stopColor='currentColor' stopOpacity='0.22' />
          <stop offset='100%' stopColor='currentColor' stopOpacity='0' />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinejoin='round'
        strokeLinecap='round'
        vectorEffect='non-scaling-stroke'
      />
    </svg>
  )
}

export default Sparkline
