import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '../../utils/cn.js'

// Menu opened by a trigger. trigger: ({ open }) => node (render a button).
// items: [{ label, onSelect, icon, danger, divider }]
const Dropdown = ({ trigger, items, align = 'right', className }) => {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const rootRef = useRef(null)
  const actionable = items.map((item, i) => (item.divider ? -1 : i)).filter(i => i >= 0)

  useEffect(() => {
    if (!open) return undefined
    const onDown = e => { if (!rootRef.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const onKeyDown = e => {
    if (e.key === 'Escape') setOpen(false)
    if (!open && ['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); setOpen(true); setActive(actionable[0]) }
    else if (open && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      const at = actionable.indexOf(active)
      const next = e.key === 'ArrowDown' ? (at + 1) % actionable.length : (at - 1 + actionable.length) % actionable.length
      setActive(actionable[next])
    } else if (open && e.key === 'Enter' && active >= 0) { e.preventDefault(); select(items[active]) }
  }

  const select = item => { setOpen(false); item.onSelect?.() }

  return (
    <div ref={rootRef} className={cn('relative inline-block', className)} onKeyDown={onKeyDown}>
      <span onClick={() => setOpen(o => !o)} aria-haspopup='menu' aria-expanded={open}>{trigger({ open })}</span>
      <AnimatePresence>
        {open && (
          <motion.ul
            role='menu'
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className={cn('absolute z-50 mt-2 min-w-48 rounded-ui-lg border border-border bg-surface p-1.5 shadow-elev-3', align === 'right' ? 'right-0' : 'left-0')}
          >
            {items.map((item, i) =>
              item.divider ? <li key={i} role='separator' className='my-1 h-px bg-border' /> : (
                <li key={item.label} role='none'>
                  <button type='button' role='menuitem' onClick={() => select(item)} onMouseEnter={() => setActive(i)} className={cn('flex w-full items-center gap-2.5 rounded-ui-sm px-3 py-2 text-left text-sm transition-ui', item.danger ? 'text-danger-500' : 'text-fg', active === i && 'bg-surface-sunken')}>
                    {item.icon && <item.icon aria-hidden='true' className='size-4 opacity-70' />}
                    {item.label}
                  </button>
                </li>
              )
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Dropdown
