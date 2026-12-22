import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../utils/cn.js'

// Shows 1 … 4 5 6 … 20 style page numbers. page is 1-based.
const pageList = (page, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const set = new Set([1, total, page - 1, page, page + 1])
  const sorted = [...set].filter(n => n >= 1 && n <= total).sort((a, b) => a - b)
  return sorted.flatMap((n, i) => (i && n - sorted[i - 1] > 1 ? ['…' + n, n] : [n]))
}

const base = 'focus-ring grid size-9 place-items-center rounded-ui-md text-sm transition-ui'

const Pagination = ({ page, totalPages, onChange, className }) => {
  if (totalPages <= 1) return null
  return (
    <nav aria-label='Pagination' className={cn('flex items-center justify-center gap-1', className)}>
      <button type='button' aria-label='Previous page' disabled={page <= 1} onClick={() => onChange(page - 1)} className={cn(base, 'hover:bg-surface-sunken disabled:opacity-40')}>
        <ChevronLeft aria-hidden='true' className='size-4' />
      </button>
      {pageList(page, totalPages).map(n =>
        typeof n === 'string' ? (
          <span key={n} aria-hidden='true' className='grid size-9 place-items-center text-fg-subtle'>…</span>
        ) : (
          <button key={n} type='button' aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)} className={cn(base, n === page ? 'bg-fg font-medium text-canvas' : 'text-fg hover:bg-surface-sunken')}>
            {n}
          </button>
        )
      )}
      <button type='button' aria-label='Next page' disabled={page >= totalPages} onClick={() => onChange(page + 1)} className={cn(base, 'hover:bg-surface-sunken disabled:opacity-40')}>
        <ChevronRight aria-hidden='true' className='size-4' />
      </button>
    </nav>
  )
}

export default Pagination
