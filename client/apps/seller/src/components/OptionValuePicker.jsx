import { useEffect, useId, useRef, useState } from 'react'
import { FiChevronDown, FiPlus, FiX } from 'react-icons/fi'
import { presetsForOption } from '../utils/optionPresets.js'

const panelClass =
  'absolute left-0 right-0 top-[calc(100%+4px)] z-20 border border-line bg-white shadow-[0_12px_32px_rgba(28,25,23,0.12)]'

// Click to pick Size / Color values from a list, or type a custom one and add it.
const OptionValuePicker = ({ optionName, values, onChange, id }) => {
  const listId = useId()
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState('')

  const selected = values || []
  const presets = presetsForOption(optionName)
  const selectedSet = new Set(selected.map(value => value.toLowerCase()))
  const available = presets.filter(value => !selectedSet.has(value.toLowerCase()))

  useEffect(() => {
    if (!open) return

    const onPointerDown = event => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }

    const onKeyDown = event => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const toggleValue = value => {
    const key = value.toLowerCase()
    if (selectedSet.has(key)) {
      onChange(selected.filter(item => item.toLowerCase() !== key))
      return
    }

    onChange([...selected, value])
  }

  const addCustom = () => {
    const next = custom.trim()
    if (!next) return

    if (!selectedSet.has(next.toLowerCase())) {
      onChange([...selected, next])
    }

    setCustom('')
    inputRef.current?.focus()
  }

  const summary =
    selected.length === 0
      ? presets.length
        ? 'Click to choose values'
        : 'Click to add values'
      : `${selected.length} selected`

  return (
    <div ref={rootRef} className='relative'>
      <button
        type='button'
        id={id}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(current => !current)}
        className='flex h-11 w-full items-center gap-2 border border-line bg-white px-3 text-left text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'
      >
        <span className={`min-w-0 flex-1 truncate ${selected.length ? 'text-ink' : 'text-ink-soft'}`}>
          {selected.length ? selected.join(', ') : summary}
        </span>
        <FiChevronDown
          aria-hidden='true'
          className={`size-4 shrink-0 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {selected.length > 0 && (
        <div className='mt-2 flex flex-wrap gap-1.5'>
          {selected.map(value => (
            <span
              key={value}
              className='inline-flex max-w-full items-center gap-1 border border-line bg-ivory px-2 py-1 text-xs font-medium'
            >
              <span className='truncate'>{value}</span>
              <button
                type='button'
                onClick={() => toggleValue(value)}
                aria-label={`Remove ${value}`}
                className='text-ink-soft transition-colors hover:text-bad'
              >
                <FiX aria-hidden='true' className='size-3.5' />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div id={listId} role='listbox' aria-multiselectable='true' className={panelClass}>
          <div className='max-h-56 overflow-y-auto p-2'>
            {presets.length > 0 ? (
              <div className='flex flex-wrap gap-1.5'>
                {presets.map(value => {
                  const active = selectedSet.has(value.toLowerCase())
                  return (
                    <button
                      key={value}
                      type='button'
                      role='option'
                      aria-selected={active}
                      onClick={() => toggleValue(value)}
                      className={`min-h-9 border px-3 text-sm transition-colors ${
                        active
                          ? 'border-ink bg-ink text-ivory'
                          : 'border-line bg-white hover:border-ink'
                      }`}
                    >
                      {value}
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className='px-1 py-2 text-sm text-ink-soft'>
                No preset list for this option. Add your own values below.
              </p>
            )}

            {presets.length > 0 && available.length === 0 && (
              <p className='mt-2 px-1 text-xs text-ink-soft'>All suggested values are selected.</p>
            )}
          </div>

          <div className='border-t border-line p-2'>
            <label htmlFor={`${id}-custom`} className='mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>
              Custom value
            </label>
            <div className='flex gap-2'>
              <input
                ref={inputRef}
                id={`${id}-custom`}
                value={custom}
                onChange={event => setCustom(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addCustom()
                  }
                }}
                placeholder='Type and add'
                className='h-10 min-w-0 flex-1 border border-line bg-white px-3 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'
              />
              <button
                type='button'
                onClick={addCustom}
                disabled={!custom.trim()}
                className='inline-flex h-10 shrink-0 items-center gap-1.5 border border-ink bg-ink px-3 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40'
              >
                <FiPlus aria-hidden='true' className='size-4' />
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default OptionValuePicker
