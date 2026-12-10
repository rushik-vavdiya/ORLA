import { useEffect, useRef, useState } from 'react'

// Fades its children up once they scroll into view. Plays once.
const Reveal = ({ as: Element = 'div', delay = 0, className = '', children, ...props }) => {
  const ref = useRef(null)
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const element = ref.current
    if (visible || !element) return undefined

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setVisible(true)
        observer.disconnect()
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [visible])

  return (
    <Element
      ref={ref}
      data-visible={visible}
      style={{ '--reveal-delay': `${delay}ms` }}
      className={`reveal ${className}`}
      {...props}
    >
      {children}
    </Element>
  )
}

export default Reveal
