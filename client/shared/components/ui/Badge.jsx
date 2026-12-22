import { cn } from '../../utils/cn.js'

const tones = {
  neutral: 'bg-surface-sunken text-fg-muted',
  brand: 'bg-primary-soft text-primary',
  success: 'bg-success-50 text-success-700 dark:text-success-500',
  warning: 'bg-warning-50 text-warning-700 dark:text-warning-500',
  danger: 'bg-danger-50 text-danger-700 dark:text-danger-500',
  info: 'bg-info-50 text-info-700 dark:text-info-500',
  solid: 'bg-fg text-canvas'
}

// Small status label. dot adds a coloured dot in front.
const Badge = ({ tone = 'neutral', dot = false, className, children }) => (
  <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone], className)}>
    {dot && <span aria-hidden='true' className='size-1.5 rounded-full bg-current' />}
    {children}
  </span>
)

export default Badge
