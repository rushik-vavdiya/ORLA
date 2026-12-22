import { useState } from 'react'
import { cn } from '../../utils/cn.js'

const sizes = { xs: 'size-6 text-[10px]', sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-base', xl: 'size-20 text-xl' }

const initials = name => (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

// Round photo; falls back to initials when there is no image or it fails to load.
const Avatar = ({ src, name, size = 'md', className }) => {
  const [failed, setFailed] = useState(false)
  return (
    <span className={cn('inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary-soft font-semibold text-primary', sizes[size], className)}>
      {src && !failed ? <img src={src} alt={name || ''} loading='lazy' onError={() => setFailed(true)} className='size-full object-cover' /> : <span aria-label={name}>{initials(name)}</span>}
    </span>
  )
}

export default Avatar
