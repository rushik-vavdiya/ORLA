import { useId } from 'react'
import { cn } from '../../utils/cn.js'

// Label + control + hint/error. Pass a render function to receive the ids to wire up.
const Field = ({ label, hint, error, required, className, children }) => {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  const control = typeof children === 'function' ? children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined }) : children

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className='text-sm font-medium text-fg'>
          {label}
          {required && <span aria-hidden='true' className='ml-0.5 text-danger-500'>*</span>}
        </label>
      )}
      {control}
      {error ? (
        <p id={`${id}-err`} role='alert' className='text-xs text-danger-500'>{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className='text-xs text-fg-muted'>{hint}</p>
      ) : null}
    </div>
  )
}

export const controlClass =
  'focus-ring w-full rounded-ui-md border border-border-strong bg-surface px-3.5 text-sm text-fg placeholder:text-fg-subtle transition-ui hover:border-fg-subtle focus:border-ring disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger-500'

export default Field
