import { Check } from 'lucide-react'
import { cn } from '../../utils/cn.js'

// Multi-step progress (checkout, product form). steps: ['Address', 'Payment', …], current: 0-based index
const Stepper = ({ steps, current, className }) => (
  <ol className={cn('flex w-full items-center', className)} aria-label='Progress'>
    {steps.map((label, i) => {
      const done = i < current
      const active = i === current
      return (
        <li key={label} aria-current={active ? 'step' : undefined} className={cn('flex items-center', i < steps.length - 1 && 'flex-1')}>
          <span className='flex items-center gap-2.5'>
            <span className={cn('grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold transition-ui', done && 'bg-primary text-fg-on-brand', active && 'bg-fg text-canvas ring-4 ring-primary-soft', !done && !active && 'bg-surface-sunken text-fg-subtle')}>
              {done ? <Check aria-hidden='true' className='size-4' strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn('hidden text-sm sm:block', active ? 'font-medium text-fg' : 'text-fg-muted')}>{label}</span>
          </span>
          {i < steps.length - 1 && <span aria-hidden='true' className={cn('mx-3 h-px flex-1 transition-ui', done ? 'bg-primary' : 'bg-border-strong')} />}
        </li>
      )
    })}
  </ol>
)

export default Stepper
