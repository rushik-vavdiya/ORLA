import { useState } from 'react'
import { getFlagUrl } from '../../utils/locationData.js'

/**
 * Renders a country flag from Express `/flags/{iso}.svg` (flag-icons).
 * Falls back to the emoji when the SVG is missing.
 */
const CountryFlag = ({
  isoCode = '',
  emoji = '',
  src = '',
  title = '',
  className = 'h-3.5 w-5 shrink-0 rounded-[2px] object-cover'
}) => {
  const [failed, setFailed] = useState(false)
  const flagSrc = src || getFlagUrl(isoCode)

  if (!flagSrc || failed) {
    if (!emoji) return null
    return (
      <span aria-hidden='true' className='shrink-0 text-base leading-none'>
        {emoji}
      </span>
    )
  }

  return (
    <img
      src={flagSrc}
      alt=''
      title={title || undefined}
      loading='lazy'
      decoding='async'
      aria-hidden='true'
      onError={() => setFailed(true)}
      className={className}
    />
  )
}

export default CountryFlag
