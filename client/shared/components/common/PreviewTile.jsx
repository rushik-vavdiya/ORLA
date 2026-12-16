import { FiX } from 'react-icons/fi'

// A small square preview of one photo or video, with an optional remove button
const PreviewTile = ({ src, alt = '', video = false, isNew = false, onRemove, removeLabel, disabled }) => (
  <li className={`relative aspect-square overflow-hidden border bg-stone ${isNew ? 'border-clay' : 'border-line'}`}>
    {video ? (
      <video src={src} preload='metadata' muted className='size-full object-cover' />
    ) : (
      <img src={src} alt={alt} loading='lazy' className='size-full object-cover' />
    )}

    {(video || isNew) && (
      <span className='absolute bottom-1 left-1 bg-ink/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white'>
        {video ? 'Video' : 'New'}
      </span>
    )}

    {onRemove && (
      <button
        type='button'
        onClick={onRemove}
        disabled={disabled}
        aria-label={removeLabel}
        className='absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-ink/75 text-white transition-colors hover:bg-bad disabled:opacity-50'
      >
        <FiX aria-hidden='true' className='size-4' />
      </button>
    )}
  </li>
)

export default PreviewTile
