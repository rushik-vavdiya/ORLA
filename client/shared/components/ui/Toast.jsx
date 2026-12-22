import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { cn } from '../../utils/cn.js'

const kinds = {
  success: { icon: CircleCheck, tone: 'text-success-500' },
  error: { icon: CircleAlert, tone: 'text-danger-500' },
  info: { icon: Info, tone: 'text-info-500' }
}

// The look of one toast card
export const ToastCard = ({ kind = 'info', title, description, onClose, className }) => {
  const { icon: Icon, tone } = kinds[kind]
  return (
    <div role='status' className={cn('pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-ui-lg border border-border bg-surface p-4 shadow-elev-3', className)}>
      <Icon aria-hidden='true' className={cn('mt-0.5 size-5 shrink-0', tone)} />
      <div className='min-w-0 flex-1'>
        <p className='text-sm font-medium text-fg'>{title}</p>
        {description && <p className='mt-0.5 text-sm text-fg-muted'>{description}</p>}
      </div>
      {onClose && <button type='button' aria-label='Dismiss' onClick={onClose} className='focus-ring rounded text-fg-subtle hover:text-fg'><X aria-hidden='true' className='size-4' /></button>}
    </div>
  )
}

export default ToastCard
