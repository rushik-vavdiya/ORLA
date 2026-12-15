import { useEffect, useMemo, useRef, useState } from 'react'
import { resizedImage } from '@shared/utils/image.js'
import {
  IMAGE_ACCEPT,
  MAX_IMAGE_MB,
  MAX_REVIEW_IMAGES,
  MAX_VIDEO_MB,
  VIDEO_ACCEPT,
  checkReviewFile,
  isVideoFile
} from '@shared/utils/reviewForm.js'

const tileClass = 'relative size-20 overflow-hidden border border-line bg-stone/50'

// Add, keep or remove the photos and video of a review.
// existing: files already saved on the review. value: { files, removed } (kept by the parent form).
const ReviewMediaPicker = ({ existing = [], value, onChange, disabled }) => {
  const photoInput = useRef(null)
  const videoInput = useRef(null)
  const [error, setError] = useState('')

  const kept = existing.filter(item => !value.removed.includes(item.publicId))
  const counts = {
    images: kept.filter(item => item.kind === 'image').length + value.files.filter(file => !isVideoFile(file)).length,
    videos: kept.filter(item => item.kind === 'video').length + value.files.filter(isVideoFile).length
  }

  // Preview addresses for the new files, released when they change
  const previews = useMemo(() => value.files.map(file => URL.createObjectURL(file)), [value.files])
  useEffect(() => () => previews.forEach(url => URL.revokeObjectURL(url)), [previews])

  const addFiles = event => {
    const picked = Array.from(event.target.files || [])
    event.target.value = ''
    if (!picked.length) return

    const running = { ...counts }
    const accepted = []
    let message = ''

    for (const file of picked) {
      const problem = checkReviewFile(file, running)

      if (problem) {
        message = problem
        continue
      }

      if (isVideoFile(file)) running.videos += 1
      else running.images += 1
      accepted.push(file)
    }

    setError(message)
    if (accepted.length) onChange({ ...value, files: [...value.files, ...accepted] })
  }

  const removeNew = index =>
    onChange({ ...value, files: value.files.filter((_, position) => position !== index) })

  const removeSaved = publicId =>
    onChange({ ...value, removed: [...value.removed, publicId] })

  const removeButton = (label, onClick) => (
    <button
      type='button'
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
      className='absolute right-1 top-1 grid size-6 place-items-center bg-ink/80 text-sm leading-none text-white hover:bg-bad'
    >
      ×
    </button>
  )

  const buttonClass =
    'inline-flex min-h-10 items-center gap-2 border border-line bg-white px-4 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <div>
      <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
        Photos and video <span className='font-normal normal-case tracking-normal'>(optional)</span>
      </p>

      {(kept.length > 0 || value.files.length > 0) && (
        <ul className='mt-3 flex flex-wrap gap-3'>
          {kept.map(item => (
            <li key={item.publicId} className={tileClass}>
              {item.kind === 'video' ? (
                <video src={`${item.url}#t=0.1`} preload='metadata' muted className='size-full object-cover' />
              ) : (
                <img src={resizedImage(item.url, 200)} alt='' className='size-full object-cover' />
              )}
              {item.kind === 'video' && <span aria-hidden='true' className='absolute bottom-1 left-1 bg-ink/80 px-1.5 text-[10px] text-white'>VIDEO</span>}
              {removeButton('Remove this file from the review', () => removeSaved(item.publicId))}
            </li>
          ))}
          {value.files.map((file, index) => (
            <li key={`${file.name}-${file.lastModified}-${index}`} className={`${tileClass} border-clay`}>
              {isVideoFile(file) ? (
                <video src={previews[index]} muted className='size-full object-cover' />
              ) : (
                <img src={previews[index]} alt='' className='size-full object-cover' />
              )}
              {isVideoFile(file) && <span aria-hidden='true' className='absolute bottom-1 left-1 bg-ink/80 px-1.5 text-[10px] text-white'>VIDEO</span>}
              {removeButton('Remove this file', () => removeNew(index))}
            </li>
          ))}
        </ul>
      )}

      <div className='mt-3 flex flex-wrap gap-2'>
        <button type='button' disabled={disabled || counts.images >= MAX_REVIEW_IMAGES} onClick={() => photoInput.current?.click()} className={buttonClass}>
          + Photos ({counts.images}/{MAX_REVIEW_IMAGES})
        </button>
        <button type='button' disabled={disabled || counts.videos >= 1} onClick={() => videoInput.current?.click()} className={buttonClass}>
          + Video ({counts.videos}/1)
        </button>
        <input ref={photoInput} type='file' accept={IMAGE_ACCEPT} multiple hidden onChange={addFiles} />
        <input ref={videoInput} type='file' accept={VIDEO_ACCEPT} hidden onChange={addFiles} />
      </div>
      <p className='mt-2 text-xs text-ink-soft'>
        Up to {MAX_REVIEW_IMAGES} photos (JPEG, PNG, WEBP, {MAX_IMAGE_MB} MB each) and one video (MP4, WEBM, MOV, {MAX_VIDEO_MB} MB).
      </p>
      {error && <p role='alert' className='mt-2 text-xs text-bad'>{error}</p>}
    </div>
  )
}

export default ReviewMediaPicker
