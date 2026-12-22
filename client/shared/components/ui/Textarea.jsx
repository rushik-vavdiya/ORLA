import { forwardRef } from 'react'
import { cn } from '../../utils/cn.js'
import Field, { controlClass } from './Field.jsx'

const Textarea = forwardRef(function Textarea(
  { label, hint, error, required, rows = 4, className, wrapperClassName, ...props },
  ref
) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={wrapperClassName}>
      {aria => <textarea ref={ref} rows={rows} required={required} {...aria} {...props} className={cn(controlClass, 'resize-y py-2.5', className)} />}
    </Field>
  )
})

export default Textarea
