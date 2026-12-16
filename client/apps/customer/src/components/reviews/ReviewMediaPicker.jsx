import { useState } from 'react'
import { FileDrop, UploadHint } from '@shared/components/common/FileDrop.jsx'
import PreviewTile from '@shared/components/common/PreviewTile.jsx'
import usePreviews from '@shared/utils/usePreviews.js'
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

// Add, keep or remove the photos and video of a review.
// existing: files already saved on the review. value: { files, removed } (kept by the parent form).
const ReviewMediaPicker = ({ existing = [], value, onChange, disabled }) => {
  const [error, setError] = useState('')

  const kept = existing.filter(item => !value.removed.includes(item.publicId))
  const counts = {
    images: kept.filter(item => item.kind === 'image').length + value.files.filter(file => !isVideoFile(file)).length,
    videos: kept.filter(item => item.kind === 'video').length + value.files.filter(isVideoFile).length
  }

  const previews = usePreviews(value.files)
  const isFull = counts.images >= MAX_REVIEW_IMAGES && counts.videos >= 1

  const addFiles = picked => {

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

  return (
    <div>
      <p className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>
        Photos and video <span className='font-normal normal-case tracking-normal'>(optional)</span>
      </p>

      {(kept.length > 0 || value.files.length > 0) && (
        <ul className='mt-3 grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-3'>
          {kept.map(item => (
            <PreviewTile
              key={item.publicId}
              src={item.kind === 'video' ? `${item.url}#t=0.1` : resizedImage(item.url, 200)}
              video={item.kind === 'video'}
              disabled={disabled}
              onRemove={() => removeSaved(item.publicId)}
              removeLabel='Remove this file from the review'
            />
          ))}
          {value.files.map((file, index) => (
            <PreviewTile
              key={previews[index]}
              src={previews[index]}
              video={isVideoFile(file)}
              isNew
              disabled={disabled}
              onRemove={() => removeNew(index)}
              removeLabel={`Remove ${file.name}`}
            />
          ))}
        </ul>
      )}

      {!isFull && (
        <FileDrop
          accept={`${IMAGE_ACCEPT},${VIDEO_ACCEPT}`}
          multiple
          disabled={disabled}
          onFiles={addFiles}
          label='Add photos or a video'
          className='mt-3 border-dashed bg-white'
        >
          <UploadHint
            title='Click or drag photos and video here'
            hint={`Photos ${counts.images}/${MAX_REVIEW_IMAGES} · Video ${counts.videos}/1`}
          />
        </FileDrop>
      )}

      <p className='mt-2 text-xs text-ink-soft'>
        Up to {MAX_REVIEW_IMAGES} photos (JPG, PNG, WEBP, AVIF, HEIC and more, {MAX_IMAGE_MB} MB each) and one video (MP4, WEBM, MOV, {MAX_VIDEO_MB} MB).
      </p>
      {error && <p role='alert' className='mt-2 text-xs text-bad'>{error}</p>}
    </div>
  )
}

export default ReviewMediaPicker
