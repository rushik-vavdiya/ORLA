import { Star } from 'lucide-react'
import { cn } from '../../utils/cn.js'

// Read-only star rating (0-5, halves round to the nearest star fill). count shows "(128)".
const Rating = ({ value = 0, count, size = 'sm', className }) => {
  const px = size === 'sm' ? 'size-3.5' : 'size-5'
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)} role='img' aria-label={`Rated ${value} out of 5`}>
      <span className='flex'>
        {[1, 2, 3, 4, 5].map(n => (
          <Star key={n} aria-hidden='true' className={cn(px, n <= Math.round(value) ? 'fill-accent-500 text-accent-500' : 'text-border-strong')} />
        ))}
      </span>
      {count != null && <span className='text-xs text-fg-muted'>({count})</span>}
    </span>
  )
}

export default Rating
