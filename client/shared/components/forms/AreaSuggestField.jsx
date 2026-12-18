import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { FiMapPin, FiX } from 'react-icons/fi'
import {
  fetchAreaSuggestions,
  fetchCityAreas
} from '../../utils/locationData.js'

const fieldStyles = {
  auth: 'min-h-12 border border-[var(--line)] bg-[var(--ivory)] text-[13px] outline-none transition focus-within:border-[var(--clay)] focus-within:ring-1 focus-within:ring-[var(--clay)]',
  apply:
    'min-h-12 rounded-lg border border-line bg-ivory text-[13px] outline-none transition focus:border-clay focus-within:ring-1 focus-within:ring-clay'
}

const DEBOUNCE_MS = 220

/**
 * City area / locality suggestions (India Post offices + PIN).
 * Opens with the full main-area list; typing filters it. Selecting fills PIN.
 */
const AreaSuggestField = ({
  id,
  label = 'Area / locality',
  value = '',
  city = '',
  state = '',
  country = '',
  onSelect,
  onChange,
  required = false,
  disabled = false,
  variant = 'auth',
  className = '',
  placeholder = 'Search or pick an area'
}) => {
  const listId = useId()
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState(value || '')
  const [cityAreas, setCityAreas] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [loadingCity, setLoadingCity] = useState(false)
  const [loadingSearch, setLoadingSearch] = useState(false)
  const [highlight, setHighlight] = useState(0)

  useEffect(() => {
    if (!open) setQuery(value || '')
  }, [value, open])

  // Prefetch every locality for the selected city (cached)
  useEffect(() => {
    if (disabled || !city || !state) {
      setCityAreas([])
      setSuggestions([])
      setLoadingCity(false)
      return undefined
    }

    const controller = new AbortController()
    let active = true
    setLoadingCity(true)
    setCityAreas([])

    fetchCityAreas({
      city,
      state,
      country,
      signal: controller.signal
    })
      .then(list => {
        if (!active) return
        setCityAreas(list)
        setSuggestions(list.slice(0, 120))
      })
      .catch(() => {
        if (active) {
          setCityAreas([])
          setSuggestions([])
        }
      })
      .finally(() => {
        if (active) setLoadingCity(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [city, state, country, disabled])

  // Filter local list + optional remote fill-in while typing
  useEffect(() => {
    if (disabled || !city) return undefined

    const controller = new AbortController()
    const timer = setTimeout(() => {
      const term = query.trim()
      setLoadingSearch(true)
      fetchAreaSuggestions(term, {
        city,
        state,
        country,
        signal: controller.signal,
        areas: cityAreas
      })
        .then(list => {
          if (!controller.signal.aborted) {
            setSuggestions(list)
            setHighlight(0)
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            const needle = term.toLowerCase()
            setSuggestions(
              needle
                ? cityAreas.filter(item =>
                    `${item.name} ${item.postalCode}`.toLowerCase().includes(needle)
                  )
                : cityAreas
            )
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoadingSearch(false)
        })
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, city, state, country, disabled, cityAreas])

  useEffect(() => {
    if (!open) return undefined

    const onPointer = event => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false)
        setQuery(value || '')
      }
    }

    document.addEventListener('mousedown', onPointer)
    return () => document.removeEventListener('mousedown', onPointer)
  }, [open, value])

  const loading = loadingCity || loadingSearch
  const showList = open && !disabled

  const statusText = useMemo(() => {
    if (loadingCity) return 'Loading areas for this city…'
    if (!cityAreas.length && !loading) {
      return 'No areas found — type an area name manually'
    }
    if (loadingSearch && suggestions.length === 0) return 'Searching…'
    if (suggestions.length === 0) {
      return 'No matches — keep typing or enter manually'
    }
    return ''
  }, [loadingCity, loading, loadingSearch, cityAreas.length, suggestions.length])

  const pick = item => {
    onSelect?.(item)
    onChange?.(item.name)
    setQuery(item.name)
    setOpen(false)
  }

  const clear = event => {
    event.preventDefault()
    event.stopPropagation()
    onChange?.('')
    setQuery('')
    setSuggestions(cityAreas.slice(0, 120))
    setOpen(true)
    inputRef.current?.focus()
  }

  const onKeyDown = event => {
    if (!open || !suggestions.length) {
      if (event.key === 'ArrowDown') setOpen(true)
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlight(index => Math.min(index + 1, suggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlight(index => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const item = suggestions[highlight]
      if (item) pick(item)
    } else if (event.key === 'Escape') {
      setOpen(false)
      setQuery(value || '')
    }
  }

  return (
    <div ref={rootRef} className={`relative grid gap-2 ${className}`}>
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

      <div className={`relative ${fieldStyles[variant] || fieldStyles.auth}`}>
        <div className='flex min-h-12 items-center gap-2 px-[13px]'>
          <FiMapPin aria-hidden='true' className='size-4 shrink-0 text-ink-soft' />
          <input
            ref={inputRef}
            id={id}
            type='text'
            role='combobox'
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete='list'
            disabled={disabled}
            autoComplete='address-level3'
            maxLength={200}
            placeholder={
              disabled
                ? 'Select city first'
                : loadingCity
                  ? 'Loading areas…'
                  : placeholder
            }
            value={query}
            onFocus={() => !disabled && setOpen(true)}
            onChange={event => {
              const next = event.target.value
              setQuery(next)
              onChange?.(next)
              setOpen(true)
            }}
            onKeyDown={onKeyDown}
            className='min-w-0 flex-1 bg-transparent py-3 text-[13px] outline-none disabled:cursor-not-allowed disabled:opacity-60'
          />
          {query ? (
            <button
              type='button'
              aria-label='Clear area'
              disabled={disabled}
              onMouseDown={clear}
              className='grid size-7 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-stone hover:text-ink disabled:opacity-40'
            >
              <FiX aria-hidden='true' className='size-3.5' />
            </button>
          ) : null}
        </div>

        {showList && (
          <div className='absolute left-0 right-0 top-[calc(100%+4px)] z-40 overflow-hidden border border-line bg-white shadow-[0_18px_40px_-24px_rgba(var(--ink-rgb),0.45)]'>
            {cityAreas.length > 0 && (
              <p className='border-b border-line px-3 py-2 text-[11px] text-ink-soft'>
                {suggestions.length} area
                {suggestions.length === 1 ? '' : 's'}
                {query.trim() ? ' matching' : ` in ${city}`}
                {' · '}select to auto-fill PIN
              </p>
            )}
            <ul
              id={listId}
              role='listbox'
              aria-label={label || 'Area suggestions'}
              className='max-h-72 overflow-y-auto py-1'
            >
              {statusText && suggestions.length === 0 ? (
                <li className='px-3 py-3 text-sm text-ink-soft'>{statusText}</li>
              ) : (
                suggestions.map((item, index) => {
                  const focused = index === highlight
                  return (
                    <li key={item.id} role='option' aria-selected={focused}>
                      <button
                        type='button'
                        onMouseEnter={() => setHighlight(index)}
                        onMouseDown={event => {
                          event.preventDefault()
                          pick(item)
                        }}
                        className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left ${
                          focused ? 'bg-clay/10 text-ink' : 'hover:bg-stone/70'
                        }`}
                      >
                        <span className='min-w-0'>
                          <span className='block truncate text-[13px] font-medium'>
                            {item.name}
                          </span>
                          <span className='block truncate text-xs text-ink-soft'>
                            {[item.city, item.state].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        {item.postalCode ? (
                          <span className='shrink-0 text-[12px] tabular-nums text-ink-soft'>
                            {item.postalCode}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  )
                })
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

export default AreaSuggestField
