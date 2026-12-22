import { useId, useState } from 'react'
import { cn } from '../../utils/cn.js'

// Hint on hover and keyboard focus. side: 'top' | 'bottom' | 'right'
const sides = { top: 'bottom-full left-1/2 mb-2 -translate-x-1/2', bottom: 'top-full left-1/2 mt-2 -translate-x-1/2', right: 'left-full top-1/2 ml-2 -translate-y-1/2' }

const Tooltip = ({ content, side = 'top', className, children }) => {
  const id = useId()
  const [show, setShow] = useState(false)
  return (
    <span className={cn('relative inline-flex', className)} onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)} onFocus={() => setShow(true)} onBlur={() => setShow(false)} aria-describedby={show ? id : undefined}>
      {children}
      {show && <span id={id} role='tooltip' className={cn('pointer-events-none absolute z-50 whitespace-nowrap rounded-ui-sm bg-fg px-2.5 py-1.5 text-xs font-medium text-canvas shadow-elev-2', sides[side])}>{content}</span>}
    </span>
  )
}

export default Tooltip
