import { useState } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'

const inputVariants = {
  auth: 'box-border h-12 w-full border border-[var(--line)] bg-[var(--ivory)] px-[13px] text-[13px] outline-none transition focus:border-[var(--clay)] focus:ring-1 focus:ring-[var(--clay)]',
  authPassword: 'box-border h-12 w-full border border-[var(--line)] bg-[var(--ivory)] pl-[13px] pr-12 text-[13px] outline-none transition focus:border-[var(--clay)] focus:ring-1 focus:ring-[var(--clay)]',
  footer: 'w-full min-w-0 bg-transparent py-3 text-[clamp(18px,1.8vw,26px)] tracking-[-.02em] text-[var(--ivory)] outline-none placeholder:text-white/40'
}

const Input = ({
  id,
  label,
  type = 'text',
  value,
  defaultValue,
  onChange,
  required = false,
  labelClassName = 'text-[11px] font-medium uppercase tracking-[.07em]',
  wrapperClassName = 'grid gap-2 content-start',
  variant = 'auth',
  className = '',
  ...inputProps
}) => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? '')
  const isPassword = type === 'password'
  const hasPasswordText = value !== undefined
    ? String(value ?? '').length > 0
    : String(uncontrolledValue ?? '').length > 0
  const inputVariant =
    isPassword && variant === 'auth' ? 'authPassword' : variant

  return (
    <div className={wrapperClassName}>
      {label && (
        <label htmlFor={id} className={labelClassName}>
          {label}
          {required && (
            <span className='text-bad' aria-hidden='true'>
              {' '}
              *
            </span>
          )}
        </label>
      )}
      <div className={isPassword ? 'relative' : undefined}>
        <input
          {...inputProps}
          id={id}
          required={required}
          value={value}
          defaultValue={defaultValue}
          onChange={event => {
            if (value === undefined) setUncontrolledValue(event.target.value)
            if (!event.target.value) setIsPasswordVisible(false)
            onChange?.(event)
          }}
          type={isPassword && hasPasswordText && isPasswordVisible ? 'text' : type}
          className={`${inputVariants[inputVariant] || inputVariants.auth} ${className}`}
        />
        {isPassword && hasPasswordText && (
          <button
            type='button'
            aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
            aria-controls={id}
            aria-pressed={isPasswordVisible}
            onClick={() => setIsPasswordVisible(visible => !visible)}
            className='absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-[var(--ink-soft)] transition-colors hover:text-[var(--clay)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--clay)]'
          >
            {isPasswordVisible
              ? <FiEyeOff aria-hidden='true' className='h-[18px] w-[18px]' />
              : <FiEye aria-hidden='true' className='h-[18px] w-[18px]' />}
          </button>
        )}
      </div>
    </div>
  )
}

export default Input
