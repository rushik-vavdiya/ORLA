import { Inbox } from 'lucide-react'
import { cn } from '../../utils/cn.js'

// "Nothing here yet" block. action: any node (usually a Button).
const EmptyState = ({ icon: Icon = Inbox, title, description, action, className }) => (
  <div className={cn('flex flex-col items-center justify-center px-6 py-16 text-center', className)}>
    <span className='mb-4 grid size-14 place-items-center rounded-full bg-primary-soft text-primary'>
      <Icon aria-hidden='true' className='size-6' />
    </span>
    <h3 className='font-heading text-lg font-semibold text-fg'>{title}</h3>
    {description && <p className='mt-1.5 max-w-sm text-sm text-fg-muted'>{description}</p>}
    {action && <div className='mt-5'>{action}</div>}
  </div>
)

export default EmptyState
