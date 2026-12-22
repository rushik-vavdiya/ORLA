import { forwardRef } from 'react'
import { cn } from '../../utils/cn.js'
import Field, { controlClass } from './Field.jsx'

// Text input. Give `label`, `hint` or `error` to wrap it in a Field.
const Input = forwardRef(function Input(
  { label, hint, error, required, leftIcon, rightSlot, className, wrapperClassName, ...props },
  ref
) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      {aria => (
        <div className='relative'>
          {leftIcon && <span className='pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-fg-subtle'>{leftIcon}</span>}
          <input
            ref={ref}
            required={required}
            {...aria}
            {...props}
            className={cn(controlClass, 'h-11', leftIcon && 'pl-10', rightSlot && 'pr-11', className)}
          />
          {rightSlot && <span className='absolute inset-y-0 right-2 flex items-center'>{rightSlot}</span>}
        </div>
      )}
    </Field>
  )
})

export default Input
