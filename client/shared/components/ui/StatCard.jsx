import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { cn } from '../../utils/cn.js'
import Card from './Card.jsx'
import Skeleton from './Skeleton.jsx'

// KPI tile. trend = percent change (number): shows an arrow. spark = optional node (sparkline).
const StatCard = ({ label, value, trend, hint, icon: Icon, spark, loading = false, className }) => {
  const up = trend >= 0
  return (
    <Card className={cn('flex flex-col gap-3', className)}>
      <div className='flex items-center justify-between gap-3'>
        <p className='text-sm text-fg-muted'>{label}</p>
        {Icon && <span className='grid size-9 place-items-center rounded-ui-md bg-primary-soft text-primary'><Icon aria-hidden='true' className='size-4.5' /></span>}
      </div>
      {loading ? <Skeleton className='h-8 w-28' /> : <p className='font-heading text-fluid-2xl font-semibold tabular-nums text-fg'>{value}</p>}
      <div className='flex items-end justify-between gap-3'>
        <p className='flex items-center gap-1.5 text-xs text-fg-muted'>
          {trend != null && !loading && (
            <span className={cn('inline-flex items-center gap-0.5 font-medium', up ? 'text-success-500' : 'text-danger-500')}>
              {up ? <ArrowUpRight aria-hidden='true' className='size-3.5' /> : <ArrowDownRight aria-hidden='true' className='size-3.5' />}
              {Math.abs(trend)}%
            </span>
          )}
          {hint}
        </p>
        {spark}
      </div>
    </Card>
  )
}

export default StatCard
