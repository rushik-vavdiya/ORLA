import { forwardRef } from 'react'
import { cn } from '../../utils/cn.js'

const Radio = forwardRef(function Radio({ label, className, ...props }, ref) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2.5 text-sm text-fg has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50', className)}>
      <input ref={ref} type='radio' {...props} className='size-5 shrink-0 appearance-none rounded-full border border-border-strong bg-surface transition-ui checked:border-[6px] checked:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring' />
      {label}
    </label>
  )
})

export default Radio
