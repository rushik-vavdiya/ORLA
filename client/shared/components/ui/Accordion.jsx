import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../utils/cn.js'

// items: [{ id, title, content }]. multiple lets several stay open.
const Accordion = ({ items, multiple = false, defaultOpen = [], className }) => {
  const group = useId()
  const [open, setOpen] = useState(defaultOpen)
  const toggle = id => setOpen(o => (o.includes(id) ? o.filter(x => x !== id) : multiple ? [...o, id] : [id]))

  return (
    <div className={cn('divide-y divide-border rounded-ui-lg border border-border bg-surface', className)}>
      {items.map(item => {
        const isOpen = open.includes(item.id)
        return (
          <div key={item.id}>
            <h3>
              <button type='button' id={`${group}-${item.id}-btn`} aria-expanded={isOpen} aria-controls={`${group}-${item.id}`} onClick={() => toggle(item.id)} className='focus-ring flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-fg'>
                {item.title}
                <ChevronDown aria-hidden='true' className={cn('size-4 shrink-0 text-fg-subtle transition-ui', isOpen && 'rotate-180')} />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div id={`${group}-${item.id}`} role='region' aria-labelledby={`${group}-${item.id}-btn`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className='overflow-hidden'>
                  <div className='px-5 pb-5 text-sm leading-relaxed text-fg-muted'>{item.content}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}

export default Accordion
