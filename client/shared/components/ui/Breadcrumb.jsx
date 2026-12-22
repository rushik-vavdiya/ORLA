import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn.js'

// items: [{ label, to }]  (last item = current page, no link needed)
const Breadcrumb = ({ items, className }) => (
  <nav aria-label='Breadcrumb' className={className}>
    <ol className='flex flex-wrap items-center gap-1.5 text-sm text-fg-muted'>
      {items.map((item, i) => {
        const last = i === items.length - 1
        return (
          <li key={`${item.label}-${i}`} className='flex items-center gap-1.5'>
            {item.to && !last ? <Link to={item.to} className='focus-ring rounded transition-ui hover:text-fg'>{item.label}</Link> : <span aria-current={last ? 'page' : undefined} className={cn(last && 'font-medium text-fg')}>{item.label}</span>}
            {!last && <ChevronRight aria-hidden='true' className='size-3.5 text-fg-subtle' />}
          </li>
        )
      })}
    </ol>
  </nav>
)

export default Breadcrumb
