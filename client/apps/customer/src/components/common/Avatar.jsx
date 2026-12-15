import { useState } from 'react'
import { getInitials } from '@shared/utils/format.js'

// A round profile picture. Shows the initials when there is no photo or it fails to load.
const Avatar = ({ src, name, className = 'size-12 text-sm' }) => {
  const [failedSrc, setFailedSrc] = useState(null)
  const showPhoto = Boolean(src) && failedSrc !== src

  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-ink font-display font-semibold tracking-wide text-ivory ${className}`}
    >
      {showPhoto ? (
        <img
          src={src}
          alt={name ? `${name} profile photo` : 'Profile photo'}
          className='size-full object-cover'
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span aria-hidden='true'>{getInitials(name)}</span>
      )}
    </span>
  )
}

export default Avatar
