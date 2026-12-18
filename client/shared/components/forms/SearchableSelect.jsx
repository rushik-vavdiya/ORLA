import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { FiChevronDown, FiX } from 'react-icons/fi'
import CountryFlag from './CountryFlag.jsx'

const fieldStyles = {
  auth: 'box-border h-12 border border-[var(--line)] bg-[var(--ivory)] text-[13px] outline-none transition focus-within:border-[var(--clay)] focus-within:ring-1 focus-within:ring-[var(--clay)]',
  apply:
    'box-border h-12 rounded-lg border border-line bg-ivory text-[13px] outline-none transition focus-within:border-clay focus-within:ring-1 focus-within:ring-clay'
}

/**
 * Type-to-search combobox.
 * Options: [{ value, label, keywords?, leading?, buttonLabel?, flagSrc?, isoCode? }]
 * allowCustom: keep typed text even when it is not in the list (city fallback).
 */

/** Flags only when option.flagSrc is set (country + phone dial — not state/city). */
const OptionFlag = ({ option, className }) => {
  if (!option?.flagSrc) return null
  return (
    <CountryFlag
      isoCode={option.isoCode}
      src={option.flagSrc}
      emoji={typeof option.leading === 'string' ? option.leading : ''}
      title={option.label}
      className={className}
    />
  )
}
const SearchableSelect = ({
  id,
  label,
  required = false,
  value = '',
  options = [],
  onChange,
  placeholder = 'Search…',
  disabled = false,
  emptyMessage = 'No matches',
  variant = 'auth',
  className = '',
  allowCustom = false,
  loading = false,
  clearable = true
}) => {
  const listId = useId()
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)

  const selected = useMemo(() => {
    const match = options.find(option => option.value === value)
    if (match) return match
    if (value) return { value, label: value }
    return null
  }, [options, value])

  // While open, filter by what the user typed; otherwise show the saved label
  const displayValue = open ? query : selected?.buttonLabel || selected?.label || ''

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return options
    return options.filter(option => {
      const haystack = `${option.label} ${option.keywords || ''} ${option.value}`.toLowerCase()
      return haystack.includes(term)
    })
  }, [options, query])

  useEffect(() => {
    if (!open) return undefined

    const onPointer = event => {
      if (!rootRef.current?.contains(event.target)) {
        commitCustomOrClose()
      }
    }

    const onKey = event => {
      if (event.key === 'Escape') {
        setOpen(false)
        setQuery('')
      }
    }

    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, query, allowCustom, value])

  useEffect(() => {
    setHighlight(0)
  }, [query, open])

  const pick = option => {
    onChange?.(option.value, option)
    setOpen(false)
    setQuery('')
  }

  const commitCustomOrClose = () => {
    const typed = query.trim()
    if (allowCustom && typed && typed !== value) {
      const match = options.find(
        option => option.label.toLowerCase() === typed.toLowerCase()
      )
      onChange?.(match ? match.value : typed, match || null)
    }
    setOpen(false)
    setQuery('')
  }

  const clear = event => {
    event.preventDefault()
    event.stopPropagation()
    onChange?.('', null)
    setQuery('')
    setOpen(true)
    inputRef.current?.focus()
  }

  const openAndSync = () => {
    if (disabled) return
    setQuery('')
    setOpen(true)
  }

  const onKeyDown = event => {
    if (disabled) return

    if (!open && (event.key === 'ArrowDown' || event.key.length === 1)) {
      if (event.key === 'ArrowDown') event.preventDefault()
      setOpen(true)
    }

    if (!open) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlight(index =>
        Math.min(index + 1, Math.max(filtered.length - 1, 0))
      )
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlight(index => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const option = filtered[highlight]
      if (option) pick(option)
      else if (allowCustom && query.trim()) commitCustomOrClose()
    } else if (event.key === 'Tab') {
      commitCustomOrClose()
    }
  }

  return (
    <div ref={rootRef} className={`relative grid min-w-0 gap-2 ${className}`}>
      {label && (
        <label htmlFor={id} className='text-[11px] font-medium uppercase tracking-[0.07em]'>
          {label}
          {required && (
            <span className='text-bad' aria-hidden='true'>
              {' '}
              *
            </span>
          )}
        </label>
      )}

      <div className={`relative w-full min-w-0 ${fieldStyles[variant] || fieldStyles.auth}`}>
        <div className='flex h-full min-w-0 items-center gap-1.5 px-2.5'>
          {!open && (
            <OptionFlag
              option={selected}
              className='h-3.5 w-5 shrink-0 rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(var(--ink-rgb),0.08)]'
            />
          )}
          <input
            ref={inputRef}
            id={id}
            type='text'
            role='combobox'
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete='list'
            disabled={disabled}
            autoComplete='off'
            placeholder={loading ? 'Loading…' : placeholder}
            value={displayValue}
            onFocus={openAndSync}
            onClick={openAndSync}
            onChange={event => {
              setQuery(event.target.value)
              if (!open) setOpen(true)
            }}
            onKeyDown={onKeyDown}
            className='min-w-0 flex-1 bg-transparent py-0 text-[13px] outline-none disabled:cursor-not-allowed disabled:opacity-60'
          />
          {value && clearable ? (
            <button
              type='button'
              aria-label='Clear selection'
              disabled={disabled}
              onMouseDown={clear}
              className='grid size-6 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-stone hover:text-ink disabled:opacity-40'
            >
              <FiX aria-hidden='true' className='size-3.5' />
            </button>
          ) : (
            <FiChevronDown
              aria-hidden='true'
              className={`size-3.5 shrink-0 text-ink-soft transition-transform ${
                open ? 'rotate-180' : ''
              }`}
            />
          )}
        </div>

        {open && !disabled && (
          <div className='absolute left-0 right-0 top-[calc(100%+4px)] z-40 overflow-hidden border border-line bg-white shadow-[0_18px_40px_-24px_rgba(var(--ink-rgb),0.45)]'>
            <ul
              id={listId}
              role='listbox'
              aria-label={label || 'Options'}
              className='max-h-56 overflow-y-auto py-1'
            >
              {loading ? (
                <li className='px-3 py-3 text-sm text-ink-soft'>Loading…</li>
              ) : filtered.length === 0 ? (
                <li className='px-3 py-3 text-sm text-ink-soft'>
                  {allowCustom && query.trim()
                    ? `Press Enter to use “${query.trim()}”`
                    : emptyMessage}
                </li>
              ) : (
                filtered.map((option, index) => {
                  const active = option.value === value
                  const focused = index === highlight
                  return (
                    <li key={option.value} role='option' aria-selected={active}>
                      <button
                        type='button'
                        onMouseEnter={() => setHighlight(index)}
                        onMouseDown={event => {
                          event.preventDefault()
                          pick(option)
                        }}
                        className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-[13px] ${
                          focused || active
                            ? 'bg-clay/10 text-ink'
                            : 'hover:bg-stone/70'
                        }`}
                      >
                        <OptionFlag
                          option={option}
                          className='h-3.5 w-5 shrink-0 rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(var(--ink-rgb),0.08)]'
                        />
                        <span className='min-w-0 flex-1 truncate'>{option.label}</span>
                      </button>
                    </li>
                  )
                })
              )}
            </ul>
          </div>
        )}
      </div>

      <input
        tabIndex={-1}
        aria-hidden='true'
        required={required}
        value={value}
        onChange={() => {}}
        className='pointer-events-none absolute h-px w-px opacity-0'
      />
    </div>
  )
}

export default SearchableSelect
