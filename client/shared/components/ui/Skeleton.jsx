import { cn } from '../../utils/cn.js'

// Placeholder shape while data loads. Size it with classes: <Skeleton className='h-4 w-32' />
const Skeleton = ({ className, circle = false }) => (
  <div
    aria-hidden='true'
    className={cn('relative animate-pulse overflow-hidden bg-surface-sunken motion-reduce:animate-none', circle ? 'rounded-full' : 'rounded-ui-sm', className)}
  />
)

export const SkeletonText = ({ lines = 3, className }) => (
  <div role='status' aria-label='Loading' className={cn('space-y-2', className)}>
    {Array.from({ length: lines }, (_, i) => <Skeleton key={i} className={cn('h-3.5', i === lines - 1 ? 'w-2/3' : 'w-full')} />)}
  </div>
)

export default Skeleton
