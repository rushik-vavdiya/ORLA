import { useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  removeProfilePhotoThunk,
  updateProfilePhotoThunk
} from '@shared/redux/thunks/auth.thunk.js'

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 5 * 1024 * 1024

// Add, change or remove the profile photo
const ProfilePhotoControls = () => {
  const dispatch = useDispatch()
  const inputRef = useRef(null)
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

  const handleFile = event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!ALLOWED.includes(file.type)) return setError('Use a JPG, PNG or WebP photo.')
    if (file.size > MAX_BYTES) return setError('The photo must be 5 MB or smaller.')

    run(updateProfilePhotoThunk(file))
  }

  const buttonClass =
    'text-[11px] font-semibold uppercase tracking-[0.12em] underline-offset-4 hover:underline disabled:opacity-50'

  return (
    <div className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-1'>
      <input ref={inputRef} type='file' accept={ALLOWED.join(',')} onChange={handleFile} className='sr-only' tabIndex={-1} />
      <button type='button' disabled={busy} onClick={() => inputRef.current?.click()} className={buttonClass}>
        {busy ? 'Saving…' : hasPhoto ? 'Change photo' : 'Add photo'}
      </button>
      {hasPhoto && !busy && (
        <button type='button' onClick={() => run(removeProfilePhotoThunk())} className={`${buttonClass} text-bad`}>
          Remove
        </button>
      )}
      {error && <p role='alert' className='w-full text-xs text-bad'>{error}</p>}
    </div>
  )
}

export default ProfilePhotoControls
