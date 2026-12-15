import { useEffect, useState } from 'react'
import { resizedImage } from '@shared/utils/image.js'

// Photos and video of a saved review. Click one to view it larger.
const ReviewMedia = ({ media = [], className = '' }) => {
  const [open, setOpen] = useState(null)

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = event => { if (event.key === 'Escape') setOpen(null) }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [open])

  if (!Array.isArray(media) || media.length === 0) return null

  return (
    <>
      <ul className={`flex flex-wrap gap-2 ${className}`}>
        {media.map(item => (
          <li key={item.publicId}>
            <button
              type='button'
              onClick={() => setOpen(item)}
              aria-label={item.kind === 'video' ? 'Play review video' : 'View review photo'}
              className='relative block size-16 overflow-hidden border border-line bg-stone/50 transition-colors hover:border-ink sm:size-20'
            >
              {item.kind === 'video' ? (
                <>
                  <video src={`${item.url}#t=0.1`} preload='metadata' muted className='size-full object-cover' />
                  <span aria-hidden='true' className='absolute inset-0 grid place-items-center bg-ink/30 text-lg text-white'>▶</span>
                </>
              ) : (
                <img src={resizedImage(item.url, 200)} alt='' loading='lazy' className='size-full object-cover' />
              )}
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <div
          role='dialog'
          aria-modal='true'
          aria-label='Review media'
          onClick={() => setOpen(null)}
          className='fixed inset-0 z-[200] grid place-items-center bg-ink/85 p-4'
        >
          <button
            type='button'
            onClick={() => setOpen(null)}
            aria-label='Close'
            className='absolute right-4 top-4 grid size-11 place-items-center text-3xl text-white'
          >
            ×
          </button>
          <div onClick={event => event.stopPropagation()} className='max-h-full max-w-4xl'>
            {open.kind === 'video' ? (
              <video src={open.url} controls autoPlay className='max-h-[85vh] max-w-full' />
            ) : (
              <img src={resizedImage(open.url, 1400)} alt='Review photo' className='max-h-[85vh] max-w-full object-contain' />
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default ReviewMedia
