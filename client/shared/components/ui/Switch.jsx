import { cn } from '../../utils/cn.js'

// On/off toggle. Controlled: <Switch checked={on} onChange={setOn} label='Notifications' />
const Switch = ({ checked, onChange, label, disabled, className }) => (
  <label className={cn('inline-flex cursor-pointer items-center gap-3 text-sm text-fg', disabled && 'cursor-not-allowed opacity-50', className)}>
    <button
      type='button'
      role='switch'
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cn('focus-ring relative h-6 w-11 shrink-0 rounded-full transition-ui', checked ? 'bg-primary' : 'bg-border-strong')}
    >
      <span className={cn('absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-elev-1 transition-ui', checked && 'translate-x-5')} />
    </button>
    {label}
  </label>
)

export default Switch
