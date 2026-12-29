import { RATES } from '@shared/utils/formatPrice.js'
import useCurrency from '@shared/utils/useCurrency.js'
import { useLayoutEffect, useRef } from 'react'

const DURATION = 900

// Counts up to the value. The format function must be stable (defined outside the component).
const AnimatedNumber = ({ value, format }) => {
  const textRef = useRef(null)
  const shownRef = useRef(0) // the number on screen right now
  const currency = useCurrency()
  const rate = RATES[currency] // money is written again when the currency or its rate changes

  useLayoutEffect(() => {
    const element = textRef.current
    const from = shownRef.current
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    element.textContent = format(from)

    if (reduceMotion || from === value) {
      shownRef.current = value
      element.textContent = format(value)
      return undefined
    }

    const startedAt = performance.now()
    let frame

    const step = now => {
      const progress = Math.min(1, (now - startedAt) / DURATION)
      const eased = 1 - (1 - progress) ** 3

      shownRef.current = from + (value - from) * eased
      element.textContent = format(shownRef.current)

      if (progress < 1) frame = requestAnimationFrame(step)
    }

    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, format, currency, rate])

  // Screen readers get the final number, not the counting
  return (
    <>
      <span className='sr-only'>{format(value)}</span>
      <span ref={textRef} aria-hidden='true' />
    </>
  )
}

export default AnimatedNumber
