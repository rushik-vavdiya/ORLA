import { X } from 'lucide-react'
import { cn } from '../../utils/cn.js'

// Selectable filter chip. Give onRemove to show a remove (x) button (active filters).
const Chip = ({ selected = false, onClick, onRemove, className, children }) => (
  <span
    className={cn(
      'inline-flex h-9 items-center gap-1 rounded-full border px-3.5 text-sm transition-ui',
      selected ? 'border-fg bg-fg text-canvas' : 'border-border-strong bg-surface text-fg hover:bg-surface-sunken',
      className
    )}
  >
    <button type='button' aria-pressed={onClick ? selected : undefined} onClick={onClick} className='focus-ring rounded-full'>
      {children}
    </button>
    {onRemove && (
      <button type='button' aria-label={`Remove ${typeof children === 'string' ? children : 'filter'}`} onClick={onRemove} className='focus-ring -mr-1 grid size-5 place-items-center rounded-full hover:bg-white/20'>
        <X aria-hidden='true' className='size-3.5' />
      </button>
    )}
  </span>
)

export default Chip
