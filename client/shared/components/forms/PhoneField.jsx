import { useId, useMemo, useState } from 'react'
import SearchableSelect from './SearchableSelect.jsx'
import {
  formatPhoneValue,
  getDialCodes,
  parsePhoneValue
} from '../../utils/locationData.js'

const inputStyles = {
  auth: 'box-border h-12 min-w-0 w-full border border-[var(--line)] bg-[var(--ivory)] px-[13px] text-[13px] outline-none transition focus:border-[var(--clay)] focus:ring-1 focus:ring-[var(--clay)]',
  apply:
    'box-border h-12 min-w-0 w-full rounded-lg border border-line bg-ivory px-[13px] text-[13px] outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'
}

const dialOptions = getDialCodes().map(entry => ({
  value: entry.dialCode,
  label: `${entry.dialCode} · ${entry.name}`,
  buttonLabel: entry.dialCode,
  keywords: `${entry.name} ${entry.dialCode} ${entry.isoCode}`,
  leading: entry.flag,
  flagSrc: entry.flagSrc,
  isoCode: entry.isoCode
}))

/**
 * Required phone input with a searchable country dial-code on the left.
 * Emits a single string like "+91 9876543210" via onChange(fullPhone).
 */
const PhoneField = ({
  id,
  label = 'Phone',
  value = '',
  onChange,
  required = true,
  disabled = false,
  variant = 'auth',
  defaultCountry = 'IN',
  className = '',
  name = 'phone',
  autoComplete = 'tel-national',
  showHint = true
}) => {
  const nationalId = useId()
  const fieldId = id || nationalId
  const parsed = useMemo(
    () => parsePhoneValue(value, defaultCountry),
    [value, defaultCountry]
  )

  const [draft, setDraft] = useState(null)
  const draftPhone = draft
    ? formatPhoneValue(draft.dialCode, draft.nationalNumber)
    : null
  const usingDraft = Boolean(draft && draftPhone === value)
  const dialCode = usingDraft ? draft.dialCode : parsed.dialCode
  const national = usingDraft ? draft.nationalNumber : parsed.nationalNumber

  const emit = (nextDial, nextNational) => {
    setDraft({ dialCode: nextDial, nationalNumber: nextNational })
    onChange?.(formatPhoneValue(nextDial, nextNational))
  }

  return (
    <div className={`grid min-w-0 gap-2 content-start ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className='text-[11px] font-medium uppercase tracking-[0.07em]'
        >
          {label}
          {required && (
            <span className='text-bad' aria-hidden='true'>
              {' '}
              *
            </span>
          )}
        </label>
      )}

      <div className='flex min-w-0 items-stretch gap-2'>
        <SearchableSelect
          id={`${fieldId}-country`}
          value={dialCode}
          options={dialOptions}
          disabled={disabled}
          variant={variant}
          placeholder='Code'
          required={required}
          clearable={false}
          className='w-[6.75rem] shrink-0'
          onChange={nextDial => {
            const code = nextDial || dialCode
            emit(code, national)
          }}
        />

        <input
          id={fieldId}
          name={name}
          type='tel'
          inputMode='numeric'
          autoComplete={autoComplete}
          disabled={disabled}
          required={required}
          minLength={7}
          maxLength={15}
          pattern='[0-9\s\-()]{7,15}'
          title='Enter a valid phone number'
          placeholder='Phone number'
          aria-label='Phone number'
          value={national}
          onChange={event => {
            const next = event.target.value.replace(/[^\d\s\-()]/g, '')
            emit(dialCode, next)
          }}
          className={inputStyles[variant] || inputStyles.auth}
        />
      </div>

      {showHint && (
        <p className='text-[11px] leading-4 text-ink-soft'>
          Includes country code ·{' '}
          <span className='font-medium tabular-nums text-ink'>
            {formatPhoneValue(dialCode, national) || 'required'}
          </span>
        </p>
      )}
    </div>
  )
}

export default PhoneField
