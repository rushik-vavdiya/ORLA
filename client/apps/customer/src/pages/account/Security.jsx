import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { FiCheck, FiEye, FiEyeOff, FiLock, FiLogOut, FiMail, FiMonitor, FiSmartphone } from 'react-icons/fi'
import { changePassword, getSessions, logoutAllDevices, revokeSession } from '@shared/api/auth.api.js'
import { logoutThunk } from '@shared/redux/thunks/auth.thunk.js'

const emptyForm = { currentPassword: '', newPassword: '', confirmPassword: '' }

const rules = [
  ['At least 8 characters', p => p.length >= 8],
  ['Upper and lower case letters', p => /[a-z]/.test(p) && /[A-Z]/.test(p)],
  ['At least one number', p => /\d/.test(p)],
  ['A symbol, or 14+ characters', p => /[^A-Za-z0-9]/.test(p) || p.length >= 14]
]

const levels = [
  ['Enter a password', 'bg-line', 'text-ink-soft'],
  ['Weak', 'bg-bad', 'text-bad'],
  ['Fair', 'bg-warn', 'text-warn'],
  ['Good', 'bg-clay', 'text-clay'],
  ['Strong', 'bg-ok', 'text-ok']
]

const getError = error =>
  error.response?.data?.errors?.[0]?.message ||
  error.response?.data?.message ||
  'Could not change your password. Please try again.'

const PasswordField = ({ label, name, value, onChange, autoComplete, hint, hintTone = 'text-ink-soft' }) => {
  const [visible, setVisible] = useState(false)

  return (
    <div className='grid gap-2'>
      <label htmlFor={name} className='text-sm font-medium'>{label}</label>
      <div className='relative'>
        <FiLock aria-hidden='true' className='pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-soft' />
        <input
          id={name}
          type={visible ? 'text' : 'password'}
          name={name}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required
          className='h-12 w-full rounded-lg border border-line bg-ivory/60 pl-11 pr-12 text-sm outline-none transition focus:border-clay focus:bg-white focus:ring-2 focus:ring-clay/15'
        />
        <button
          type='button'
          onClick={() => setVisible(v => !v)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className='absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center text-ink-soft transition-colors hover:bg-white hover:text-ink'
        >
          {visible ? <FiEyeOff aria-hidden='true' className='size-4' /> : <FiEye aria-hidden='true' className='size-4' />}
        </button>
      </div>
      {hint && <p className={`text-xs ${hintTone}`}>{hint}</p>}
    </div>
  )
}

// "Chrome on Windows" from a user agent string
const deviceName = (agent = '') => {
  const browser = /Edg\//.test(agent) ? 'Edge' : /OPR\//.test(agent) ? 'Opera' : /Chrome\//.test(agent) ? 'Chrome'
    : /Firefox\//.test(agent) ? 'Firefox' : /Safari\//.test(agent) ? 'Safari' : 'Browser'
  const system = /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' : /Windows/.test(agent) ? 'Windows'
    : /Mac OS/.test(agent) ? 'macOS' : /Linux/.test(agent) ? 'Linux' : 'unknown device'
  return { label: `${browser} on ${system}`, mobile: /Android|iPhone|iPad|Mobile/.test(agent) }
}

const formatDate = value =>
  new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

// Devices logged in to this account (Auth starter sessions)
const Devices = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [sessions, setSessions] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const response = await getSessions()
      setSessions(response.data.data.sessions)
    } catch {
      setError('Could not load your devices.')
    }
  }, [])

  useEffect(() => { load() }, [load])

  const logOutDevice = async id => {
    setBusy(id)
    try {
      await revokeSession(id)
      setSessions(current => current.filter(session => session.id !== id))
    } catch {
      setError('Could not log out that device.')
    } finally {
      setBusy('')
    }
  }

  const logOutEverywhere = async () => {
    setBusy('all')
    // Leave the protected page first, so the login popup does not open over it
    navigate('/', { replace: true })
    try {
      await logoutAllDevices()
    } catch {
      // the local logout below still ends this device
    }
    await dispatch(logoutThunk())
  }

  return (
    <section className='rounded-2xl border border-line bg-white p-5 sm:p-6'>
      <div className='flex items-center justify-between gap-3'>
        <h3 className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Logged-in devices</h3>
        {sessions?.length > 0 && (
          <button
            type='button'
            onClick={logOutEverywhere}
            disabled={Boolean(busy)}
            className='text-xs font-semibold text-bad underline-offset-4 hover:underline disabled:opacity-40'
          >
            {busy === 'all' ? 'Logging out…' : 'Log out everywhere'}
          </button>
        )}
      </div>

      {error && <p role='alert' className='mt-3 text-xs text-bad'>{error}</p>}
      {!sessions && !error && <p className='mt-4 text-sm text-ink-soft'>Loading…</p>}

      <ul className='mt-4 grid gap-3'>
        {sessions?.map(session => {
          const device = deviceName(session.userAgent)
          const Icon = device.mobile ? FiSmartphone : FiMonitor
          return (
            <li key={session.id} className='flex items-center gap-3 text-sm'>
              <span className='grid size-10 shrink-0 place-items-center rounded-full bg-ivory'>
                <Icon aria-hidden='true' className='size-4' />
              </span>
              <div className='min-w-0 flex-1'>
                <p className='truncate font-medium'>
                  {device.label}
                  {session.isCurrent && <span className='ml-2 text-xs font-semibold text-ok'>This device</span>}
                </p>
                <p className='text-xs text-ink-soft'>Last active {formatDate(session.lastUsedAt)}</p>
              </div>
              {!session.isCurrent && (
                <button
                  type='button'
                  onClick={() => logOutDevice(session.id)}
                  disabled={Boolean(busy)}
                  className='text-xs font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline disabled:opacity-40'
                >
                  {busy === session.id ? '…' : 'Log out'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const Security = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useSelector(state => state.auth.user)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  const results = rules.map(([, test]) => test(form.newPassword))
  const score = form.newPassword ? results.filter(Boolean).length : 0
  const [levelLabel, levelBar, levelText] = levels[score]
  const mismatch = form.confirmPassword && form.newPassword !== form.confirmPassword
  const matches = form.confirmPassword && !mismatch

  const handleChange = event => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')

    if (form.newPassword.length < 8) return setError('New password must be at least 8 characters')
    if (form.newPassword !== form.confirmPassword) return setError('New password and confirm password do not match')
    if (form.newPassword === form.currentPassword) return setError('New password must be different from the current password')

    setSaving(true)

    try {
      await changePassword(form)
      setForm(emptyForm)
      setDone(true)

      // Every session was ended on the server, so sign in again with the new password
      setTimeout(async () => {
        navigate('/?auth=login', { replace: true })
        await dispatch(logoutThunk())
      }, 2500)
    } catch (err) {
      setError(getError(err))
    } finally {
      setSaving(false)
    }
  }

  if (done) {
    return (
      <section role='status' className='grid place-items-center rounded-2xl border border-line bg-white px-6 py-16 text-center'>
        <span className='grid size-16 place-items-center rounded-full bg-ok/10 text-ok'>
          <FiCheck aria-hidden='true' className='size-8' />
        </span>
        <h2 className='mt-5 font-display text-2xl font-semibold tracking-[-0.02em]'>Password updated</h2>
        <p className='mt-2 max-w-sm text-sm text-ink-soft'>
          For your security you have been signed out of every device. Taking you to the sign-in page…
        </p>
      </section>
    )
  }

  return (
    <div className='grid gap-6'>
      <header className='pb-1'>
        <h2 className='font-display text-[clamp(24px,2.8vw,34px)] font-semibold leading-tight tracking-[-0.03em]'>Password</h2>
        <p className='mt-2 max-w-xl text-sm text-ink-soft'>
          Choose a strong password you do not use anywhere else. You will be signed out of all devices after changing it.
        </p>
      </header>

      <div className='grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:items-start'>
        <form onSubmit={handleSubmit} noValidate className='grid gap-6 rounded-2xl border border-line bg-white p-5 sm:p-8'>
          <div>
            <h3 className='text-lg font-semibold tracking-[-0.02em]'>Change password</h3>
            <p className='mt-1 text-sm text-ink-soft'>Confirm your current password, then set a new one.</p>
          </div>

          <input type='email' name='username' autoComplete='username' value={user?.email || ''} readOnly hidden />

          <PasswordField
            label='Current password'
            name='currentPassword'
            value={form.currentPassword}
            onChange={handleChange}
            autoComplete='current-password'
          />

          <div className='border-t border-line' />

          <div className='grid gap-3'>
            <PasswordField
              label='New password'
              name='newPassword'
              value={form.newPassword}
              onChange={handleChange}
              autoComplete='new-password'
            />
            <div className='flex items-center gap-3'>
              <div className='flex flex-1 gap-1.5' aria-hidden='true'>
                {[1, 2, 3, 4].map(step => (
                  <span key={step} className={`h-1.5 flex-1 rounded-full transition-colors ${step <= score ? levelBar : 'bg-line'}`} />
                ))}
              </div>
              <span className={`text-xs font-semibold ${levelText}`}>{levelLabel}</span>
            </div>
          </div>

          <PasswordField
            label='Confirm new password'
            name='confirmPassword'
            value={form.confirmPassword}
            onChange={handleChange}
            autoComplete='new-password'
            hint={mismatch ? 'Passwords do not match.' : matches ? 'Passwords match.' : ''}
            hintTone={mismatch ? 'text-bad' : 'text-ok'}
          />

          {error && (
            <p role='alert' className='rounded-lg border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>{error}</p>
          )}

          <div className='flex flex-wrap items-center gap-4'>
            <button
              type='submit'
              disabled={saving || !form.currentPassword || !form.newPassword || !form.confirmPassword}
              className='min-h-12 rounded-full bg-ink px-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40'
            >
              {saving ? 'Updating…' : 'Update password'}
            </button>
            <button
              type='button'
              onClick={() => { setForm(emptyForm); setError('') }}
              className='text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft underline-offset-4 hover:text-ink hover:underline'
            >
              Clear
            </button>
          </div>
        </form>

        <div className='grid gap-6'>
          <section className='rounded-2xl border border-line bg-white p-5 sm:p-6'>
            <h3 className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Password requirements</h3>
            <ul className='mt-4 grid gap-3'>
              {rules.map(([label], index) => (
                <li key={label} className={`flex items-center gap-3 text-sm transition-colors ${results[index] ? 'text-ink' : 'text-ink-soft'}`}>
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full border transition-colors ${results[index] ? 'border-ok bg-ok text-white' : 'border-line'}`}>
                    {results[index] && <FiCheck aria-hidden='true' className='size-3' />}
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </section>

          <section className='rounded-2xl border border-line bg-white p-5 sm:p-6'>
            <h3 className='text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft'>Your sign-in</h3>
            <div className='mt-4 flex items-center gap-3 text-sm'>
              <span className='grid size-10 shrink-0 place-items-center rounded-full bg-ivory'>
                <FiMail aria-hidden='true' className='size-4' />
              </span>
              <div className='min-w-0'>
                <p className='truncate font-medium'>{user?.email}</p>
                <p className='text-xs capitalize text-ink-soft'>{user?.role} account</p>
              </div>
            </div>
            <p className='mt-4 flex gap-3 bg-ivory p-4 text-xs leading-relaxed text-ink-soft'>
              <FiLogOut aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-ink' />
              After you update your password you will be signed out everywhere and asked to sign in again.
            </p>
          </section>

          <Devices />
        </div>
      </div>
    </div>
  )
}

export default Security
