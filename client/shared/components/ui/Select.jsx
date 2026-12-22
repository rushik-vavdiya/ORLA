import { forwardRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../utils/cn.js'
import Field, { controlClass } from './Field.jsx'

// Native select (best on mobile). options: [{ value, label }] or pass <option> children.
const Select = forwardRef(function Select(
  { label, hint, error, required, options, className, wrapperClassName, children, ...props },
  ref
) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      {aria => (
        <div className='relative'>
          <select ref={ref} required={required} {...aria} {...props} className={cn(controlClass, 'h-11 appearance-none pr-10', className)}>
            {options ? options.map(o => <option key={o.value} value={o.value}>{o.label}</option>) : children}
          </select>
          <ChevronDown aria-hidden='true' className='pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-subtle' />
        </div>
      )}
    </Field>
  )
})

export default Select
