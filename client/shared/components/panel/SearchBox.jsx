import { useEffect, useRef, useState } from 'react'
import { FiSearch } from 'react-icons/fi'

// Search row used by the admin and seller list pages.
// onSearch(text) is called after the user pauses typing.
const SearchBox = ({ onSearch, placeholder }) => {
  const [text, setText] = useState('')
  const sent = useRef('')

  useEffect(() => {
    const value = text.trim()
    if (value === sent.current) return undefined

    const timer = setTimeout(() => {
      sent.current = value
      onSearch(value)
    }, 350)

    return () => clearTimeout(timer)
  }, [text, onSearch])

  return (
    <div className='border-b border-line px-4 py-3 sm:px-6'>
      <label className='relative block sm:max-w-sm'>
        <span className='sr-only'>{placeholder}</span>
        <FiSearch aria-hidden='true' className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft' />
        <input
          type='search'
          value={text}
          onChange={event => setText(event.target.value)}
          maxLength={100}
          placeholder={placeholder}
          className='h-10 w-full border border-line bg-ivory pl-9 pr-3 text-sm outline-none transition focus:border-clay focus:bg-white focus:ring-1 focus:ring-clay'
        />
      </label>
    </div>
  )
}

export default SearchBox
