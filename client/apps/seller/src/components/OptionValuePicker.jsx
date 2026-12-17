import { useRef, useState } from 'react'
import { FiCheck, FiChevronDown, FiPlus, FiX } from 'react-icons/fi'
import { isLightColor, nearestColorName } from '@shared/utils/colorSwatch.js'
import { COLOR_PRESETS, SIZE_GROUPS, SIZE_PRESETS, optionKind } from '../utils/optionPresets.js'
import ColorSwatch from './ColorSwatch.jsx'
import { swatchFill } from '../utils/swatch.js'

const COLORS_SHOWN = 16

const addInputClass =
  'h-10 min-w-0 flex-1 border border-line bg-white px-3 text-sm outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'

const addButtonClass =
  'inline-flex h-10 shrink-0 items-center gap-1.5 border border-ink bg-ink px-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay hover:border-clay disabled:cursor-not-allowed disabled:opacity-40'

const subLabelClass = 'text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft'

// Preset values keep the preset order (S, M, L...), custom ones follow in the order added
const orderValues = (list, presets) => {
  const rank = new Map(presets.map((value, i) => [value.toLowerCase(), i]))
  return [...list].sort((a, b) => {
    const ra = rank.get(a.toLowerCase()) ?? Infinity
    const rb = rank.get(b.toLowerCase()) ?? Infinity
    return ra === rb ? list.indexOf(a) - list.indexOf(b) : ra - rb
  })
}

// One color: a round swatch with its name under it
const ColorButton = ({ value, active, onToggle }) => {
  const fill = swatchFill(value)
  const light = isLightColor(fill)

  return (
    <button
      type='button'
      onClick={() => onToggle(value)}
      aria-pressed={active}
      title={value}
      className='group flex min-w-0 flex-col items-center gap-1.5 py-1 outline-none'
    >
      <span
        style={{ background: fill || undefined }}
        className={`relative grid size-10 place-items-center rounded-full transition ${
          light ? 'border border-line' : 'border border-black/10'
        } ${
          active
            ? 'ring-2 ring-ink ring-offset-2'
            : 'group-hover:ring-1 group-hover:ring-ink/40 group-hover:ring-offset-2'
        } group-focus-visible:ring-2 group-focus-visible:ring-clay group-focus-visible:ring-offset-2`}
      >
        {active && (
          <FiCheck
            aria-hidden='true'
            className={`size-4 ${light ? 'text-ink' : 'text-white'}`}
            strokeWidth={3}
          />
        )}
      </span>
      <span className={`w-full truncate text-center text-[11px] leading-tight ${active ? 'font-semibold text-ink' : 'text-ink-soft'}`}>
        {value}
      </span>
    </button>
  )
}

const ColorGrid = ({ selectedSet, onToggle }) => {
  const [showAll, setShowAll] = useState(false)
  // Always keep picked colors visible, even when the list is folded
  const shown = showAll
    ? COLOR_PRESETS
    : COLOR_PRESETS.filter((value, i) => i < COLORS_SHOWN || selectedSet.has(value.toLowerCase()))

  return (
    <div>
      <div className='grid grid-cols-4 gap-x-2 gap-y-2 sm:grid-cols-8'>
        {shown.map(value => (
          <ColorButton
            key={value}
            value={value}
            active={selectedSet.has(value.toLowerCase())}
            onToggle={onToggle}
          />
        ))}
      </div>
      <button
        type='button'
        onClick={() => setShowAll(current => !current)}
        aria-expanded={showAll}
        className='mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft transition-colors hover:text-ink'
      >
        {showAll ? 'Show fewer colors' : `Show all ${COLOR_PRESETS.length} colors`}
        <FiChevronDown aria-hidden='true' className={`size-3.5 transition-transform ${showAll ? 'rotate-180' : ''}`} />
      </button>
    </div>
  )
}

const SizeGrid = ({ id, selectedSet, onToggle, onSetMany }) => {
  const [tab, setTab] = useState(0)
  const group = SIZE_GROUPS[tab]
  const allOn = group.values.every(value => selectedSet.has(value.toLowerCase()))

  return (
    <div>
      <div className='flex flex-wrap items-end justify-between gap-3 border-b border-line'>
        <div role='tablist' aria-label='Size charts' className='-mb-px flex flex-wrap'>
          {SIZE_GROUPS.map((item, i) => {
            const count = item.values.filter(value => selectedSet.has(value.toLowerCase())).length
            return (
              <button
                key={item.label}
                type='button'
                role='tab'
                id={`${id}-tab-${i}`}
                aria-selected={tab === i}
                aria-controls={`${id}-panel`}
                onClick={() => setTab(i)}
                className={`border-b-2 px-3 pb-2 pt-1 text-sm transition-colors ${
                  tab === i ? 'border-ink font-semibold text-ink' : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                {item.label}
                {count > 0 && (
                  <span className='ml-1.5 rounded-full bg-clay/10 px-1.5 py-px text-[10px] font-semibold text-clay'>{count}</span>
                )}
              </button>
            )
          })}
        </div>
        <button
          type='button'
          onClick={() => onSetMany(group.values, !allOn)}
          className='pb-2 text-xs font-medium text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline'
        >
          {allOn ? 'Clear these' : 'Select all'}
        </button>
      </div>

      <div id={`${id}-panel`} role='tabpanel' aria-labelledby={`${id}-tab-${tab}`} className='mt-3 flex flex-wrap gap-2'>
        {group.values.map(value => {
          const active = selectedSet.has(value.toLowerCase())
          return (
            <button
              key={value}
              type='button'
              onClick={() => onToggle(value)}
              aria-pressed={active}
              className={`inline-flex h-10 min-w-12 items-center justify-center gap-1 border px-3 text-sm font-medium transition-colors ${
                active ? 'border-ink bg-ink text-ivory' : 'border-line bg-white text-ink hover:border-ink'
              }`}
            >
              {value}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// Pick option values: color swatches for Color, size charts for Size, free text for anything else.
const OptionValuePicker = ({ optionName, values, onChange, id }) => {
  const inputRef = useRef(null)
  const [custom, setCustom] = useState('')

  const kind = optionKind(optionName)
  const presets = kind === 'color' ? COLOR_PRESETS : kind === 'size' ? SIZE_PRESETS : []
  const selected = values || []
  const selectedSet = new Set(selected.map(value => value.toLowerCase()))

  const commit = list => onChange(orderValues(list, presets))

  const toggleValue = value => {
    const key = value.toLowerCase()
    if (selectedSet.has(key)) {
      commit(selected.filter(item => item.toLowerCase() !== key))
      return
    }
    commit([...selected, value])
  }

  const setMany = (list, on) => {
    const keys = new Set(list.map(value => value.toLowerCase()))
    if (on) {
      commit([...selected, ...list.filter(value => !selectedSet.has(value.toLowerCase()))])
    } else {
      commit(selected.filter(value => !keys.has(value.toLowerCase())))
    }
  }

  // "Red, Blue" adds both
  const addCustom = () => {
    const parts = custom.split(',').map(part => part.trim()).filter(Boolean)
    if (parts.length === 0) return

    const next = [...selected]
    const seen = new Set(selectedSet)
    for (const part of parts) {
      if (seen.has(part.toLowerCase())) continue
      seen.add(part.toLowerCase())
      next.push(part)
    }

    commit(next)
    setCustom('')
    inputRef.current?.focus()
  }

  const typed = custom.trim()
  const typedHasSwatch = kind === 'color' && typed && !typed.includes(',') && swatchFill(typed)

  return (
    <div className='grid gap-4'>
      {/* What is picked so far */}
      <div className='flex min-h-11 flex-wrap items-center gap-1.5 border border-dashed border-line bg-ivory/50 px-2.5 py-2'>
        {selected.length === 0 ? (
          <p className='px-0.5 text-sm text-ink-soft'>
            {kind === 'color'
              ? 'No colors yet. Tap a swatch below.'
              : kind === 'size'
                ? 'No sizes yet. Tap a size below.'
                : 'No values yet. Type one below and press Enter.'}
          </p>
        ) : (
          <>
            {selected.map(value => (
              <span
                key={value}
                className='inline-flex max-w-full items-center gap-1.5 border border-line bg-white py-1 pl-2 pr-1 text-xs font-medium'
              >
                {kind === 'color' && <ColorSwatch name={value} className='size-3.5' />}
                <span className='truncate'>{value}</span>
                <button
                  type='button'
                  onClick={() => toggleValue(value)}
                  aria-label={`Remove ${value}`}
                  className='grid size-5 place-items-center text-ink-soft transition-colors hover:text-bad'
                >
                  <FiX aria-hidden='true' className='size-3.5' />
                </button>
              </span>
            ))}
            <button
              type='button'
              onClick={() => onChange([])}
              className='ml-auto px-1 text-xs font-medium text-ink-soft transition-colors hover:text-bad'
            >
              Clear all
            </button>
          </>
        )}
      </div>

      {kind === 'color' && <ColorGrid selectedSet={selectedSet} onToggle={toggleValue} />}
      {kind === 'size' && <SizeGrid id={id} selectedSet={selectedSet} onToggle={toggleValue} onSetMany={setMany} />}

      {/* Add your own */}
      <div>
        <label htmlFor={id} className={`mb-1.5 block ${subLabelClass}`}>
          {kind === 'color' ? 'Add your own color' : kind === 'size' ? 'Add your own size' : 'Add values'}
        </label>
        <div className='flex gap-2'>
          {kind === 'color' && (
            <label
              title='Pick a shade'
              className='relative grid size-10 shrink-0 cursor-pointer place-items-center border border-line bg-white transition-colors hover:border-ink focus-within:border-clay focus-within:ring-1 focus-within:ring-clay'
            >
              <span className='sr-only'>Pick a shade</span>
              {typed && !typed.includes(',') ? (
                <ColorSwatch name={typed} className='size-6' />
              ) : (
                <span
                  aria-hidden='true'
                  className='size-6 rounded-full'
                  style={{ background: 'conic-gradient(from 90deg, #e04b3c, #e8c547, #4caf6a, #3f7fd0, #8a5bc4, #e04b3c)' }}
                />
              )}
              <input
                type='color'
                onChange={event => setCustom(nearestColorName(event.target.value))}
                className='absolute inset-0 size-full cursor-pointer opacity-0'
              />
            </label>
          )}
          <input
            ref={inputRef}
            id={id}
            value={custom}
            onChange={event => setCustom(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addCustom()
              }
            }}
            placeholder={
              kind === 'color' ? 'e.g. Forest Green, or pick a shade' : kind === 'size' ? 'e.g. 5XL, Free Size' : 'e.g. Cotton, Linen'
            }
            className={addInputClass}
          />
          <button type='button' onClick={addCustom} disabled={!typed} className={addButtonClass}>
            <FiPlus aria-hidden='true' className='size-4' />
            Add
          </button>
        </div>
        {kind === 'color' && typed && !typed.includes(',') && (
          <p className={`mt-1.5 text-xs ${typedHasSwatch ? 'text-ink-soft' : 'text-clay'}`}>
            {typedHasSwatch
              ? 'Shoppers will see this swatch on the product page.'
              : 'We have no swatch for this name, so shoppers will see it as text. Pick a shade to use a color we know.'}
          </p>
        )}
        {kind !== 'color' && (
          <p className='mt-1.5 text-xs text-ink-soft'>Separate several with commas.</p>
        )}
      </div>
    </div>
  )
}

export default OptionValuePicker
