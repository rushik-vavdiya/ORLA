import { forwardRef } from 'react'
import { cn } from '../../utils/cn.js'
import { buttonVariants } from './buttonStyles.js'
import Spinner from './Spinner.jsx'

const sizes = { sm: 'size-8', md: 'size-10', lg: 'size-12' }

// Icon-only button. `label` is required: it becomes the accessible name.
const IconButton = forwardRef(function IconButton(
  { label, variant = 'ghost', size = 'md', loading = false, disabled, className, children, ...props },
  ref
) {
  const isDisabled = disabled || loading
  return (
    <button
      ref={ref}
      type='button'
      aria-label={label}
      disabled={isDisabled}
      {...props}
      className={cn(
        'focus-ring inline-grid shrink-0 place-items-center rounded-full transition-ui active:scale-95',
        buttonVariants[variant],
        sizes[size],
        isDisabled && 'pointer-events-none opacity-50',
        className
      )}
    >
      {loading ? <Spinner /> : children}
    </button>
  )
})

export default IconButton
