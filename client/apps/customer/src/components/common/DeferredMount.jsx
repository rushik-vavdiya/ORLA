import { useEffect, useRef, useState } from 'react'
import { onEnterViewport } from '../../utils/viewport.js'

/**
 * Mounts children once the placeholder enters (or nears) the viewport.
 * Keeps a stable min-height so deferred sections do not collapse the layout.
 */
const DeferredMount = ({
  children,
  rootMargin = '280px 0px',
  minHeight = 320,
  fallback = null,
  className = ''
}) => {
  const ref = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (ready) return undefined
    const element = ref.current
    if (!element) return undefined

    return onEnterViewport(element, () => setReady(true), { rootMargin })
  }, [ready, rootMargin])

  return (
    <div
      ref={ref}
      className={className}
      style={
        ready
          ? { contentVisibility: 'auto' }
          : { minHeight, contentVisibility: 'auto', containIntrinsicSize: `auto ${minHeight}px` }
      }
    >
      {ready ? children : fallback}
    </div>
  )
}

export default DeferredMount
