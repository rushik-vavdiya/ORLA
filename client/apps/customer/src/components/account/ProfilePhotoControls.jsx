import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiCamera, FiTrash2 } from 'react-icons/fi'
import { FileDrop } from '@shared/components/common/FileDrop.jsx'
import { checkImageFile } from '@shared/utils/imageFile.js'
import { IMAGE_ACCEPT } from '@shared/utils/reviewForm.js'
import {
  removeProfilePhotoThunk,
  updateProfilePhotoThunk
} from '@shared/redux/thunks/auth.thunk.js'

// Add, change or remove the profile photo
const ProfilePhotoControls = () => {
  const dispatch = useDispatch()
  const hasPhoto = useSelector(state => Boolean(state.auth.user?.avatar))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async action => {
    setBusy(true)
    setError('')
    const result = await dispatch(action)
    setBusy(false)

    if (result.error) setError(result.payload || 'Something went wrong. Please try again.')
  }

  const handleFile = ([file]) => {
    const problem = checkImageFile(file)
    if (problem) return setError(problem)

    run(updateProfilePhotoThunk(file))
  }

  const buttonClass =
    'inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 text-[11px] font-semibold uppercase tracking-[0.12em]'

  return (
    <div className='mt-3 flex flex-wrap items-center gap-2'>
      <FileDrop
        accept={IMAGE_ACCEPT}
        disabled={busy}
        onFiles={handleFile}
        label={hasPhoto ? 'Change photo' : 'Add photo'}
        className='rounded-full border-dashed bg-white'
      >
        <span className={buttonClass}>
          <FiCamera aria-hidden='true' className='size-4' />
          {busy ? 'Saving…' : hasPhoto ? 'Change photo' : 'Add photo'}
        </span>
      </FileDrop>

      {hasPhoto && !busy && (
        <button
          type='button'
          onClick={() => run(removeProfilePhotoThunk())}
          className={`${buttonClass} border border-line bg-white text-bad transition-colors hover:border-bad`}
        >
          <FiTrash2 aria-hidden='true' className='size-4' />
          Remove
        </button>
      )}
      {error && <p role='alert' className='w-full text-xs text-bad'>{error}</p>}
    </div>
  )
}

export default ProfilePhotoControls
