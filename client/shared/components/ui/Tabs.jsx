import { useId, useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '../../utils/cn.js'

// tabs: [{ id, label, content, count }]. Arrow keys move between tabs.
// Uncontrolled by default; pass value + onChange to control it.
const Tabs = ({ tabs, value, onChange, defaultValue, className }) => {
  const group = useId()
  const [inner, setInner] = useState(defaultValue ?? tabs[0]?.id)
  const current = value ?? inner
  const select = id => { setInner(id); onChange?.(id) }

  const onKeyDown = e => {
    const at = tabs.findIndex(t => t.id === current)
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const next = tabs[(at + dir + tabs.length) % tabs.length]
    select(next.id)
    document.getElementById(`${group}-tab-${next.id}`)?.focus()
  }

  return (
    <div className={className}>
      <div role='tablist' onKeyDown={onKeyDown} className='flex gap-1 overflow-x-auto border-b border-border'>
        {tabs.map(t => {
          const on = t.id === current
          return (
            <button key={t.id} id={`${group}-tab-${t.id}`} role='tab' type='button' aria-selected={on} aria-controls={`${group}-panel-${t.id}`} tabIndex={on ? 0 : -1} onClick={() => select(t.id)} className={cn('focus-ring relative whitespace-nowrap px-4 py-3 text-sm font-medium transition-ui', on ? 'text-fg' : 'text-fg-muted hover:text-fg')}>
              {t.label}
              {t.count != null && <span className='ml-2 rounded-full bg-surface-sunken px-1.5 py-0.5 text-xs'>{t.count}</span>}
              {on && <motion.span layoutId={`${group}-ink`} className='absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary' />}
            </button>
          )
        })}
      </div>
      {tabs.map(t => t.id === current && (
        <div key={t.id} id={`${group}-panel-${t.id}`} role='tabpanel' aria-labelledby={`${group}-tab-${t.id}`} tabIndex={0} className='focus-ring pt-5'>{t.content}</div>
      ))}
    </div>
  )
}

export default Tabs
