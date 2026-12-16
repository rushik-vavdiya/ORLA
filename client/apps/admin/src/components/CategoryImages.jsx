import { resizedImage } from '@shared/utils/image.js'
import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { FiRefreshCw, FiTrash2 } from 'react-icons/fi'
import {
  uploadCategoryImageThunk,
  deleteCategoryImageThunk
} from '@shared/redux/thunks/category.thunk.js'
import { FileDrop, UploadHint } from '@shared/components/common/FileDrop.jsx'
import { useConfirm } from '@shared/components/common/useConfirm.jsx'
import { checkImageFile } from '@shared/utils/imageFile.js'
import { IMAGE_ACCEPT } from '@shared/utils/reviewForm.js'

// One image of a category: add, change or delete. type is 'banner' or 'main'.
const ImageUpload = ({ categoryId, type, label, url }) => {
  const dispatch = useDispatch()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirm, confirmDialog] = useConfirm()

  // Shows the loading state and the error of an upload or delete
  const run = async action => {
    setLoading(true)
    setError('')
    const result = await dispatch(action)
    if (result.error) setError(result.payload)
    setLoading(false)
  }

  const handleUpload = ([file]) => {
    const problem = checkImageFile(file)
    if (problem) return setError(problem)

    run(uploadCategoryImageThunk({ id: categoryId, type, file }))
  }

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: 'Delete this image?',
      message: 'It is deleted right away and cannot be brought back.',
      confirmLabel: 'Delete'
    })
    if (confirmed) run(deleteCategoryImageThunk({ id: categoryId, type }))
  }

  return (
    <div className='min-w-0'>
      <p className='mb-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft'>{label}</p>

      <div className='relative h-40'>
        <FileDrop
          accept={IMAGE_ACCEPT}
          disabled={loading}
          onFiles={handleUpload}
          label={url ? `Change ${label}` : `Add ${label}`}
          className={`h-full ${url ? 'overflow-hidden bg-stone' : 'border-dashed bg-ivory/40'}`}
        >
          {url ? (
            <>
              <img loading='lazy' decoding='async' src={resizedImage(url, 600)} alt='' className='size-full object-cover' />
              <span className='absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-ink/70 py-2 text-xs font-semibold text-white'>
                <FiRefreshCw aria-hidden='true' className='size-3.5' />
                Change
              </span>
            </>
          ) : (
            <UploadHint title='Upload image' hint='Click or drag here' />
          )}
        </FileDrop>

        {url && !loading && (
          <button
            type='button'
            onClick={handleDelete}
            aria-label={`Delete ${label}`}
            className='absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-white text-bad shadow transition-colors hover:bg-bad hover:text-white'
          >
            <FiTrash2 aria-hidden='true' className='size-4' />
          </button>
        )}

        {loading && (
          <p role='status' className='absolute inset-0 grid place-items-center bg-white/85 text-sm font-semibold'>
            Saving…
          </p>
        )}
      </div>

      {error && <p role='alert' className='mt-1.5 text-xs text-bad'>{error}</p>}
      {confirmDialog}
    </div>
  )
}

const CategoryImages = ({ category }) => (
  <div className='border-t border-line pt-5'>
    <div className='grid gap-4 sm:grid-cols-[3fr_2fr]'>
      <ImageUpload categoryId={category._id} type='banner' label='Banner image' url={category.bannerImage} />
      <ImageUpload categoryId={category._id} type='main' label='Main image' url={category.mainImage} />
    </div>
    <p className='mt-3 text-xs text-ink-soft'>
      JPG, PNG, WEBP, AVIF, HEIC and more, up to 5 MB. Image changes are saved immediately.
    </p>
  </div>
)

export default CategoryImages
