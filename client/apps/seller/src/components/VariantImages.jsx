import { useState } from 'react'
import { useDispatch } from 'react-redux'
import {
  addVariantImageThunk,
  deleteVariantImageThunk
} from '@shared/redux/thunks/variants.thunk.js'
import { FileDrop, UploadHint } from '@shared/components/common/FileDrop.jsx'
import PreviewTile from '@shared/components/common/PreviewTile.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import { checkImageFile } from '@shared/utils/imageFile.js'
import { IMAGE_ACCEPT } from '@shared/utils/reviewForm.js'

const MAX_IMAGES = 10

// The photos of one variant. Each change is saved straight away.
const VariantImages = ({ variant }) => {
  const dispatch = useDispatch()
  const [confirm, confirmDialog] = useConfirm()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const images = variant.images || []
  const busy = Boolean(status)

  const handleFiles = async files => {
    const room = MAX_IMAGES - images.length
    let problem = files.length > room ? `A variant can have up to ${MAX_IMAGES} images.` : ''
    const valid = []

    for (const file of files) {
      const message = checkImageFile(file)
      if (message) problem = message
      else valid.push(file)
    }

    setError(problem)

    const uploads = valid.slice(0, room)

    // One at a time, so the server adds each image to the latest list
    for (const [index, file] of uploads.entries()) {
      setStatus(`Uploading ${index + 1} of ${uploads.length}…`)
      const result = await dispatch(addVariantImageThunk({ id: variant._id, file }))

      if (result.error) {
        setError(result.payload || 'Could not upload the image')
        break
      }
    }

    setStatus('')
  }

  const handleRemove = async image => {
    const ok = await confirm({
      title: 'Delete this image?',
      message: `It will be removed from "${variant.variantName}".`,
      confirmLabel: 'Delete'
    })
    if (!ok) return

    setError('')
    setStatus('Deleting…')
    const result = await dispatch(deleteVariantImageThunk({ id: variant._id, imageId: image._id }))
    if (result.error) setError(result.payload || 'Could not delete the image')
    setStatus('')
  }

  return (
    <div className='grid gap-3'>
      <p className='text-sm font-semibold'>
        Images of {variant.variantName}
        <span className='ml-2 font-normal text-ink-soft'>{images.length}/{MAX_IMAGES}</span>
      </p>

      {images.length > 0 && (
        <ul className='flex flex-wrap gap-2 *:size-24'>
          {images.map((image, index) => (
            <PreviewTile
              key={image._id}
              src={image.url}
              alt={`${variant.variantName} image ${index + 1}`}
              disabled={busy}
              onRemove={() => handleRemove(image)}
              removeLabel={`Delete image ${index + 1}`}
            />
          ))}
        </ul>
      )}

      {images.length < MAX_IMAGES && (
        <FileDrop
          accept={IMAGE_ACCEPT}
          multiple
          disabled={busy}
          onFiles={handleFiles}
          label={`Add images to ${variant.variantName}`}
          className='border-dashed bg-white'
        >
          <UploadHint title={status || 'Click or drag images here'} hint='JPG, PNG, WEBP, AVIF, HEIC and more, up to 5 MB each' />
        </FileDrop>
      )}

      <p role='status' className='sr-only'>{status}</p>
      {error && <p role='alert' className='text-sm text-bad'>{error}</p>}
      {confirmDialog}
    </div>
  )
}

export default VariantImages
