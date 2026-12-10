import { useState } from 'react'
import { FiTrendingUp } from 'react-icons/fi'
import { MONTH_NAMES, buildRange, getYearOptions } from '../../helpers/dashboard.js'

const MODES = [
  { key: 'days', label: 'Last 30 days' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
  { key: 'custom', label: 'Custom' }
]

const selectClass = 'h-10 border border-line bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none'
const labelClass = 'grid gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-soft'

// Filter by last 30 days, a month, a year or any dates.
// Month and year apply as soon as they change; custom dates apply with the button.
const DashboardFilters = ({ onApply, loading, compareLabel }) => {
  const [filter, setFilter] = useState(() => {
    const now = new Date()

    return {
      mode: 'days',
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      startDate: '',
      endDate: ''
    }
  })
  const [error, setError] = useState('')

  const change = changes => {
    const next = { ...filter, ...changes }
    setFilter(next)
    setError('')

    // Custom dates wait for the Apply button
    if (next.mode !== 'custom') onApply(buildRange(next))
  }

  const applyCustom = event => {
    event.preventDefault()

    if (!filter.startDate || !filter.endDate) return setError('Choose both dates.')
    if (filter.startDate > filter.endDate) return setError('Start date must be before end date.')

    onApply(buildRange(filter))
  }

  return (
    <div className='mt-6 flex flex-wrap items-end gap-x-5 gap-y-3 border border-line bg-white p-3'>
      <div role='tablist' aria-label='Filter type' className='flex max-w-full overflow-x-auto border border-line'>
        {MODES.map(mode => (
          <button
            key={mode.key}
            type='button'
            role='tab'
            aria-selected={filter.mode === mode.key}
            onClick={() => change({ mode: mode.key })}
            className={`h-10 shrink-0 whitespace-nowrap px-3 text-xs font-semibold tracking-wide transition-colors sm:px-4 ${
              filter.mode === mode.key ? 'bg-ink text-ivory' : 'text-ink-soft hover:bg-ivory hover:text-ink'
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {filter.mode === 'month' && (
        <>
          <label className={labelClass}>
            Month
            <select
              value={filter.month}
              onChange={event => change({ month: Number(event.target.value) })}
              className={selectClass}
            >
              {MONTH_NAMES.map((name, index) => (
                <option key={name} value={index + 1}>{name}</option>
              ))}
            </select>
          </label>
          <YearSelect value={filter.year} onChange={year => change({ year })} />
        </>
      )}

      {filter.mode === 'year' && <YearSelect value={filter.year} onChange={year => change({ year })} />}

      {filter.mode === 'custom' && (
        <form onSubmit={applyCustom} className='flex flex-wrap items-end gap-3'>
          <label className={labelClass}>
            From
            <input
              type='date'
              value={filter.startDate}
              onChange={event => change({ startDate: event.target.value })}
              className={selectClass}
            />
          </label>
          <label className={labelClass}>
            To
            <input
              type='date'
              value={filter.endDate}
              onChange={event => change({ endDate: event.target.value })}
              className={selectClass}
            />
          </label>
          <button
            type='submit'
            disabled={loading}
            className='h-10 bg-ink px-5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay disabled:opacity-50'
          >
            Apply
          </button>
        </form>
      )}

      {error && <p role='alert' className='text-sm text-bad'>{error}</p>}

      <p className='ml-auto flex items-center gap-2 self-center text-xs text-ink-soft'>
        <FiTrendingUp aria-hidden='true' className='size-4' />
        Compared with <span className='font-medium text-ink'>{compareLabel}</span>
      </p>
    </div>
  )
}

const YearSelect = ({ value, onChange }) => (
  <label className={labelClass}>
    Year
    <select value={value} onChange={event => onChange(Number(event.target.value))} className={selectClass}>
      {getYearOptions().map(year => (
        <option key={year} value={year}>{year}</option>
      ))}
    </select>
  </label>
)

export default DashboardFilters
