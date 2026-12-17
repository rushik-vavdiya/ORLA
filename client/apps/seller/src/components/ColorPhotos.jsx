import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { FiImage, FiPlus } from 'react-icons/fi'
import { addColorImageThunk, deleteColorImageThunk } from '@shared/redux/thunks/variants.thunk.js'
import { FileDrop, UploadHint } from '@shared/components/common/FileDrop.jsx'
import PreviewTile from '@shared/components/common/PreviewTile.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import { checkImageFile } from '@shared/utils/imageFile.js'
import { IMAGE_ACCEPT } from '@shared/utils/reviewForm.js'
import { sharedImages } from '../utils/variants.js'

const MAX_IMAGES = 10

// Upload photos once for a color; the server adds them to every variant of that color
const ColorPhotos = ({ productId, color, variants }) => {
  const dispatch = useDispatch()
  const [confirm, confirmDialog] = useConfirm()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const images = sharedImages(variants)
  const busy = Boolean(status)
  const label = color || 'these'
  const count = variants.length
  // The fullest variant decides how many more fit
  const room = MAX_IMAGES - Math.max(0, ...variants.map(variant => (variant.images || []).length))

  const handleFiles = async files => {
    let problem = files.length > room ? `Each variant can have up to ${MAX_IMAGES} images, so only ${Math.max(room, 0)} more fit.` : ''
    const valid = []

    for (const file of files) {
      const message = checkImageFile(file)
      if (message) problem = message
      else valid.push(file)
    }

    setError(problem)
    const uploads = valid.slice(0, Math.max(room, 0))

    // One at a time, so each photo is added after the previous one
    for (const [index, file] of uploads.entries()) {
      setStatus(`Uploading ${index + 1} of ${uploads.length}…`)
      const result = await dispatch(addColorImageThunk({ productId, color, file }))

      if (result.error) {
        setError(result.payload || 'Could not upload the image')
        break
      }
    }

    setStatus('')
  }

  const handleRemove = async image => {
    const ok = await confirm({
      title: 'Delete this photo?',
      message: `It will be removed from all ${count} ${label} variant${count === 1 ? '' : 's'}.`,
      confirmLabel: 'Delete'
    })
    if (!ok) return

    setError('')
    setStatus('Deleting…')
    const result = await dispatch(deleteColorImageThunk({ productId, color, publicId: image.publicId }))
    if (result.error) setError(result.payload || 'Could not delete the image')
    setStatus('')
  }

  return (
    <div className='border-b border-line bg-ivory/40 px-3 py-4 sm:px-5'>
      <div className='mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
        <p className='flex items-center gap-2 text-sm font-semibold'>
          <FiImage aria-hidden='true' className='size-4 text-clay' />
          {color ? `${color} photos` : 'Photos'}
          <span className='font-normal text-ink-soft'>{images.length}/{MAX_IMAGES}</span>
        </p>
        <p className='text-xs text-ink-soft'>
          Upload once. Shown on all {count} {label} size{count === 1 ? '' : 's'}.
        </p>
      </div>

      {images.length === 0 ? (
        <FileDrop
          accept={IMAGE_ACCEPT}
          multiple
          disabled={busy || room <= 0}
          onFiles={handleFiles}
          label={`Add photos to every ${label} variant`}
          className='border-dashed bg-white'
        >
          <UploadHint
            title={status || `Add ${color ? `${color} ` : ''}photos`}
            hint={`Click or drag. Added to all ${count} sizes at once. JPG, PNG, WEBP, AVIF, HEIC, up to 5 MB each.`}
          />
        </FileDrop>
      ) : (
        <ul className='flex flex-wrap gap-2 *:size-20 sm:*:size-24'>
          {images.map((image, index) => (
            <PreviewTile
              key={image.publicId}
              src={image.url}
              alt={`${label} photo ${index + 1}`}
              disabled={busy}
              onRemove={() => handleRemove(image)}
              removeLabel={`Delete ${label} photo ${index + 1}`}
            />
          ))}
          {room > 0 && (
            <li>
              <FileDrop
                accept={IMAGE_ACCEPT}
                multiple
                disabled={busy}
                onFiles={handleFiles}
                label={`Add more photos to every ${label} variant`}
                className='grid size-full place-items-center border-dashed bg-white'
              >
                <span className='flex flex-col items-center gap-1 px-1 text-center text-xs font-medium text-ink-soft'>
                  {busy ? (
                    <span className='text-[11px] leading-tight'>{status}</span>
                  ) : (
                    <>
                      <FiPlus aria-hidden='true' className='size-5' />
                      Add
                    </>
                  )}
                </span>
              </FileDrop>
            </li>
          )}
        </ul>
      )}

      <p role='status' className='sr-only'>{status}</p>
      {error && <p role='alert' className='mt-2 text-sm text-bad'>{error}</p>}
      {confirmDialog}
    </div>
  )
}

export default ColorPhotos
