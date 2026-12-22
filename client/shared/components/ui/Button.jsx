import { forwardRef } from 'react'
import { cn } from '../../utils/cn.js'
import Spinner from './Spinner.jsx'
import { buttonSizes, buttonVariants } from './buttonStyles.js'


// Use `as={Link}` (or 'a') to render a link that looks like a button
const Button = forwardRef(function Button(
  { as: Tag = 'button', variant = 'primary', size = 'md', loading = false, disabled, leftIcon, rightIcon, className, children, ...props },
  ref
) {
  const isDisabled = disabled || loading
  const extra = Tag === 'button' ? { type: props.type || 'button', disabled: isDisabled } : { 'aria-disabled': isDisabled || undefined }

  return (
    <Tag
      ref={ref}
      aria-busy={loading || undefined}
      {...extra}
      {...props}
      className={cn(
        'focus-ring inline-flex select-none items-center justify-center whitespace-nowrap rounded-ui-md font-medium transition-ui',
        buttonVariants[variant],
        variant !== 'link' && buttonSizes[size],
        isDisabled && 'pointer-events-none opacity-50',
        className
      )}
    >
      {loading ? <Spinner /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </Tag>
  )
})

export default Button
