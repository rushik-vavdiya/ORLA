import { useState } from 'react'
import { resizedImage } from '@shared/utils/image.js'
import Chart from '@shared/components/charts/Chart.jsx'
import DonutChart from '@shared/components/charts/DonutChart.jsx'
import { RATES, formatCompactPrice, formatPaise, getCurrency } from '@shared/utils/formatPrice.js'
import { buildDays, total } from '../../utils/dashboard.js'
import Panel, { PanelLink } from './Panel.jsx'
import { SELLER_BASE_PATH } from '../../config/navigation.js'

// Kept outside the components, so the chart only redraws when the numbers change
const formatMoney = paise => formatPaise(paise)
const formatMoneyAxis = paise => formatCompactPrice(paise / 100)
const formatCount = value => String(Math.round(value))
const formatOrders = value => `${value} ${value === 1 ? 'order' : 'orders'}`

const PERIODS = [7, 30, 90]

const STATUSES = [
  { key: 'pending', label: 'pending', color: 'text-warn' },
  { key: 'confirmed', label: 'confirmed', color: 'text-clay' },
  { key: 'processing', label: 'processing', color: 'text-ink-soft' },
  { key: 'shipped', label: 'shipped', color: 'text-ink' },
  { key: 'out_for_delivery', label: 'out for delivery', color: 'text-clay/60' },
  { key: 'delivered', label: 'delivered', color: 'text-ok' },
  { key: 'cancelled', label: 'cancelled', color: 'text-bad' },
  { key: 'returned', label: 'returned', color: 'text-bad/50' }
]

const Toggle = ({ label, options, value, onChange }) => (
  <div role='group' aria-label={label} className='flex border border-line'>
    {options.map(option => (
      <button
        key={option.value}
        type='button'
        onClick={() => onChange(option.value)}
        aria-pressed={value === option.value}
        className={`h-8 px-3 text-xs font-semibold transition-colors ${value === option.value ? 'bg-ink text-ivory' : 'bg-white hover:bg-ivory'}`}
      >
        {option.label}
      </button>
    ))}
  </div>
)

export const SalesOverTime = ({ daily, className }) => {
  const [days, setDays] = useState(30)
  const [metric, setMetric] = useState('sales')
  const points = buildDays(daily, days)
  const isSales = metric === 'sales'

  return (
    <Panel
      className={className}
      title='Sales over time'
      subtitle={`${formatPaise(total(points, 'valuePaise'))} from ${formatOrders(total(points, 'orders'))} in ${days} days`}
      action={
        <div className='flex flex-wrap gap-2'>
          <Toggle label='Show' value={metric} onChange={setMetric} options={[{ value: 'sales', label: 'Sales' }, { value: 'orders', label: 'Orders' }]} />
          <Toggle label='Period' value={days} onChange={setDays} options={PERIODS.map(value => ({ value, label: `${value}d` }))} />
        </div>
      }
    >
      <div className='p-5'>
        <Chart
          points={points}
          field={isSales ? 'valuePaise' : 'orders'}
          label={isSales ? 'Sales by day' : 'Orders by day'}
          type={isSales ? 'area' : 'bar'}
          isCount={!isSales}
          unit={isSales ? RATES[getCurrency()] * 100 : 1}
          formatValue={isSales ? formatMoney : formatOrders}
          formatAxis={isSales ? formatMoneyAxis : formatCount}
        />
      </div>
    </Panel>
  )
}

export const OrderStatusChart = ({ counts }) => {
  const items = STATUSES
    .map(status => ({ ...status, value: counts.find(item => item._id === status.key)?.total || 0 }))
    .filter(item => item.value > 0)

  return (
    <Panel
      title='Orders by status'
      subtitle='All your orders'
      action={<PanelLink to={`${SELLER_BASE_PATH}/orders`}>Manage orders</PanelLink>}
    >
      {items.length > 0 ? (
        <div className='p-5'>
          <DonutChart items={items} centerLabel='Orders' />
        </div>
      ) : (
        <p className='grid min-h-64 place-items-center px-6 text-center text-sm text-ink-soft'>No orders yet.</p>
      )}
    </Panel>
  )
}

export const TopProducts = ({ products }) => {
  const best = products[0]?.valuePaise || 1

  return (
    <Panel title='Best sellers' subtitle='Your top five products by sales'>
      {products.length > 0 ? (
        <ol className='divide-y divide-line'>
          {products.map(product => (
            <li key={product._id} className='flex items-center gap-3 px-5 py-3'>
              {product.image ? (
                <img loading='lazy' src={resizedImage(product.image, 96)} alt='' className='size-12 shrink-0 bg-stone object-cover' />
              ) : (
                <span className='size-12 shrink-0 bg-stone' />
              )}
              <div className='min-w-0 flex-1'>
                <div className='flex justify-between gap-3 text-sm'>
                  <p className='truncate font-medium'>{product.name}</p>
                  <p className='shrink-0 font-semibold tabular-nums'>{formatPaise(product.valuePaise)}</p>
                </div>
                <div className='mt-2 h-1.5 overflow-hidden rounded-full bg-stone/60'>
                  <span className='dash-grow-x block h-full rounded-full bg-clay' style={{ width: `${(product.valuePaise / best) * 100}%` }} />
                </div>
                <p className='mt-1 text-xs text-ink-soft'>{product.units} sold</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className='grid min-h-40 place-items-center px-6 text-center text-sm text-ink-soft'>Your best sellers appear after your first sale.</p>
      )}
    </Panel>
  )
}
