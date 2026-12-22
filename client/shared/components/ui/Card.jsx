import { cn } from '../../utils/cn.js'

const variants = {
  flat: 'border border-border bg-surface',
  raised: 'bg-surface shadow-elev-2',
  glass: 'glass shadow-elev-2'
}

// Surface container. interactive lifts the card on hover (for clickable cards).
export const Card = ({ variant = 'flat', interactive = false, padded = true, className, children, ...props }) => (
  <div
    {...props}
    className={cn('rounded-ui-lg', variants[variant], padded && 'p-5 sm:p-6', interactive && 'transition-ui hover:-translate-y-0.5 hover:shadow-elev-3', className)}
  >
    {children}
  </div>
)

export const CardHeader = ({ title, description, action, className }) => (
  <div className={cn('mb-4 flex items-start justify-between gap-4', className)}>
    <div className='min-w-0'>
      <h3 className='font-heading text-base font-semibold text-fg'>{title}</h3>
      {description && <p className='mt-0.5 text-sm text-fg-muted'>{description}</p>}
    </div>
    {action}
  </div>
)

export default Card
