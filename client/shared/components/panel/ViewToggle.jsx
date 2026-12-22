import { LayoutGrid, List } from 'lucide-react'
import { cn } from '../../utils/cn.js'

// Table / grid switch for list pages. value: 'table' | 'grid'
const ViewToggle = ({ value, onChange, className }) => (
  <div role='group' aria-label='Change view' className={cn('inline-flex rounded-ui-md border border-line bg-ivory p-0.5', className)}>
    {[['table', List, 'Table view'], ['grid', LayoutGrid, 'Grid view']].map(([key, Icon, label]) => (
      <button key={key} type='button' aria-label={label} aria-pressed={value === key} onClick={() => onChange(key)} className={cn('grid size-8 place-items-center rounded-ui-sm transition-colors', value === key ? 'bg-white text-ink shadow-elev-1' : 'text-ink-soft hover:text-ink')}>
        <Icon aria-hidden='true' className='size-4' />
      </button>
    ))}
  </div>
)

export default ViewToggle
