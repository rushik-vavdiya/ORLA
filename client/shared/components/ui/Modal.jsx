import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '../../utils/cn.js'
import { useOverlay } from './useOverlay.js'
import IconButton from './IconButton.jsx'

const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }

// Centered dialog. footer: node pinned to the bottom (buttons).
const Modal = ({ open, onClose, title, description, size = 'md', footer, className, children }) => {
  const panelRef = useOverlay(open, onClose)

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className='fixed inset-0 z-[100] grid place-items-center p-4'>
          <motion.div className='absolute inset-0 bg-night/50 backdrop-blur-sm' initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} />
          <motion.div
            ref={panelRef}
            role='dialog'
            aria-modal='true'
            aria-label={title}
            tabIndex={-1}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className={cn('relative flex max-h-[90vh] w-full flex-col rounded-ui-xl bg-surface shadow-elev-4 outline-none', widths[size], className)}
          >
            <div className='flex items-start justify-between gap-4 px-6 pt-6'>
              <div className='min-w-0'>
                <h2 className='font-heading text-lg font-semibold text-fg'>{title}</h2>
                {description && <p className='mt-1 text-sm text-fg-muted'>{description}</p>}
              </div>
              <IconButton label='Close dialog' size='sm' onClick={onClose}><X className='size-4' /></IconButton>
            </div>
            <div className='overflow-y-auto px-6 py-5'>{children}</div>
            {footer && <div className='flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4'>{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}

export default Modal
