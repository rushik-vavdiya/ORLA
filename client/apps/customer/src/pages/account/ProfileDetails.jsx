import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiCheck, FiMail, FiUser } from 'react-icons/fi'
import { updateProfileDetailsThunk } from '@shared/redux/thunks/auth.thunk.js'

const fieldClass =
  'h-12 w-full rounded-lg border border-line bg-ivory/60 px-4 text-sm outline-none transition focus:border-clay focus:bg-white focus:ring-2 focus:ring-clay/15'

const ProfileDetails = () => {
  const dispatch = useDispatch()
  const user = useSelector(state => state.auth.user)
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleChange = event => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
    setSaved(false)
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')
    setSaved(false)
    setSaving(true)

    try {
      const result = await dispatch(updateProfileDetailsThunk({
        name: form.name.trim(),
        email: form.email.trim()
      }))

      if (updateProfileDetailsThunk.fulfilled.match(result)) {
        setForm({ name: result.payload.name, email: result.payload.email })
        setSaved(true)
      } else {
        setError(result.payload || 'Could not update your details. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  const changed = form.name.trim() !== user?.name || form.email.trim() !== user?.email

  return (
    <div className='grid gap-6'>
      <header className='pb-1'>
        <h2 className='font-display text-[clamp(24px,2.8vw,34px)] font-semibold leading-tight tracking-[-0.03em]'>
          Personal details
        </h2>
        <p className='mt-2 max-w-xl text-sm text-ink-soft'>
          Keep your name and email address up to date. Your email is also used to sign in.
        </p>
      </header>

      <form onSubmit={handleSubmit} className='grid gap-6 rounded-2xl border border-line bg-white p-5 sm:p-8'>
        <div>
          <h3 className='text-lg font-semibold tracking-[-0.02em]'>Your information</h3>
          <p className='mt-1 text-sm text-ink-soft'>Changes are saved to your account immediately.</p>
        </div>

        <div className='grid gap-5 sm:grid-cols-2'>
          <div className='grid content-start gap-2'>
            <label htmlFor='profile-name' className='text-sm font-medium'>Full name</label>
            <div className='relative'>
              <FiUser aria-hidden='true' className='pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-soft' />
              <input
                id='profile-name'
                name='name'
                type='text'
                autoComplete='name'
                value={form.name}
                onChange={handleChange}
                minLength={2}
                maxLength={80}
                required
                className={`${fieldClass} pl-11`}
              />
            </div>
          </div>

          <div className='grid content-start gap-2'>
            <label htmlFor='profile-email' className='text-sm font-medium'>Email address</label>
            <div className='relative'>
              <FiMail aria-hidden='true' className='pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-soft' />
              <input
                id='profile-email'
                name='email'
                type='email'
                autoComplete='email'
                value={form.email}
                onChange={handleChange}
                maxLength={254}
                required
                className={`${fieldClass} pl-11`}
              />
            </div>
          </div>
        </div>

        {error && (
          <p role='alert' className='rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
            {error}
          </p>
        )}
        {saved && (
          <p role='status' className='flex items-center gap-2 border border-ok/30 bg-ok/5 px-4 py-3 text-sm text-ok'>
            <FiCheck aria-hidden='true' className='size-4 shrink-0' />
            Your details have been updated.
          </p>
        )}

        <div className='flex flex-wrap items-center gap-4 border-t border-line pt-5'>
          <button
            type='submit'
            disabled={saving || !changed}
            className='min-h-12 rounded-full bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40'
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <p className='text-xs text-ink-soft'>Your account password is managed separately in Password settings.</p>
        </div>
      </form>
    </div>
  )
}

export default ProfileDetails
