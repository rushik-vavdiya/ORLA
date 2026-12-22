import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '../../utils/cn.js'
import { useOverlay } from './useOverlay.js'
import IconButton from './IconButton.jsx'

const offscreen = { right: { x: '100%' }, left: { x: '-100%' }, bottom: { y: '100%' } }
const place = { right: 'right-0 top-0 h-full w-full max-w-md', left: 'left-0 top-0 h-full w-full max-w-sm', bottom: 'bottom-0 left-0 max-h-[88vh] w-full rounded-t-ui-xl' }

// Slide-in panel (cart, filters, mobile menu). side: 'right' | 'left' | 'bottom'.
const Drawer = ({ open, onClose, title, side = 'right', footer, className, children }) => {
  const panelRef = useOverlay(open, onClose)

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className='fixed inset-0 z-[100]'>
          <motion.div className='absolute inset-0 bg-night/50 backdrop-blur-sm' initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            ref={panelRef}
            role='dialog'
            aria-modal='true'
            aria-label={title}
            tabIndex={-1}
            initial={offscreen[side]}
            animate={{ x: 0, y: 0 }}
            exit={offscreen[side]}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className={cn('absolute flex flex-col bg-surface shadow-elev-4 outline-none', place[side], className)}
          >
            <div className='flex items-center justify-between border-b border-border px-5 py-4'>
              <h2 className='font-heading text-base font-semibold text-fg'>{title}</h2>
              <IconButton label='Close' size='sm' onClick={onClose}><X className='size-4' /></IconButton>
            </div>
            <div className='flex-1 overflow-y-auto p-5'>{children}</div>
            {footer && <div className='border-t border-border p-5'>{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}

export default Drawer
