import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { CornerDownLeft, Search } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '../../utils/cn.js'
import { useOverlay } from '../ui/useOverlay.js'

// Ctrl/Cmd+K palette to jump to any section of the panel.
const CommandSearch = ({ open, onClose, navigation }) => {
  const navigate = useNavigate()
  const panelRef = useOverlay(open, onClose)
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const results = useMemo(() => {
    const all = navigation.flatMap(g => g.items.map(item => ({ ...item, group: g.title })))
    const q = query.trim().toLowerCase()
    return q ? all.filter(i => `${i.label} ${i.group}`.toLowerCase().includes(q)) : all
  }, [navigation, query])

  useEffect(() => { if (open) inputRef.current?.focus() }, [open])

  const go = item => { onClose(); setQuery(''); setActive(0); navigate(item.to) }
  const onKeyDown = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && results[active]) { e.preventDefault(); go(results[active]) }
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className='fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[14vh]'>
          <motion.div className='absolute inset-0 bg-night/50' initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={panelRef} role='dialog' aria-modal='true' aria-label='Search the panel' tabIndex={-1} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }} className='relative w-full max-w-xl overflow-hidden rounded-ui-lg border border-border bg-surface shadow-elev-4 outline-none'>
            <div className='flex items-center gap-3 border-b border-border px-4'>
              <Search aria-hidden='true' className='size-4 text-fg-subtle' />
              <input ref={inputRef} value={query} onChange={e => { setQuery(e.target.value); setActive(0) }} onKeyDown={onKeyDown} placeholder='Go to…' aria-label='Search sections' role='combobox' aria-expanded='true' aria-controls='cmd-list' className='h-14 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-fg-subtle' />
              <kbd className='rounded border border-border px-1.5 py-0.5 text-[10px] text-fg-subtle'>Esc</kbd>
            </div>
            <ul id='cmd-list' role='listbox' className='max-h-80 overflow-y-auto p-2'>
              {results.length === 0 && <li className='px-3 py-8 text-center text-sm text-fg-muted'>No matching section.</li>}
              {results.map((item, i) => (
                <li key={item.to} role='option' aria-selected={i === active}>
                  <button type='button' onClick={() => go(item)} onMouseEnter={() => setActive(i)} className={cn('flex w-full items-center gap-3 rounded-ui-md px-3 py-2.5 text-left text-sm transition-ui', i === active ? 'bg-surface-sunken text-fg' : 'text-fg-muted')}>
                    <item.icon aria-hidden='true' className='size-4' />
                    <span className='flex-1'>{item.label}</span>
                    <span className='text-xs text-fg-subtle'>{item.group}</span>
                    {i === active && <CornerDownLeft aria-hidden='true' className='size-3.5 text-fg-subtle' />}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}

export default CommandSearch
