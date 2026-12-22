import { forwardRef } from 'react'
import { Check, Minus } from 'lucide-react'
import { cn } from '../../utils/cn.js'

// Checkbox with a label. `indeterminate` shows a dash (for "select all").
const Checkbox = forwardRef(function Checkbox({ label, indeterminate = false, className, ...props }, ref) {
  return (
    <label className={cn('group inline-flex cursor-pointer items-center gap-2.5 text-sm text-fg has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50', className)}>
      <span className='relative grid size-5 shrink-0 place-items-center'>
        <input ref={ref} type='checkbox' {...props} className='peer absolute inset-0 size-full cursor-[inherit] appearance-none rounded-ui-sm border border-border-strong bg-surface transition-ui checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring' />
        {indeterminate ? <Minus aria-hidden='true' className='pointer-events-none relative size-3.5 text-fg-on-brand' strokeWidth={3} /> : <Check aria-hidden='true' className='pointer-events-none relative size-3.5 scale-0 text-fg-on-brand transition-ui peer-checked:scale-100' strokeWidth={3} />}
      </span>
      {label}
    </label>
  )
})

export default Checkbox
