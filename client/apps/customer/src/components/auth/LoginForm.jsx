import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import GoogleAuthButton from '../common/GoogleAuthButton.jsx'
import Input from '../common/Input.jsx'
import { SESSION_EXPIRED_KEY } from '@shared/api/client.js'
import { clearError } from '@shared/redux/slices/auth.slice.js'
import { loginThunk } from '@shared/redux/thunks/auth.thunk.js'

const LoginForm = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { loading, error } = useSelector((state) => state.auth)
  const [form, setForm] = useState({ email: '', password: '' })
  // Shown once, after the app signed the user out because the session ended
  const [sessionExpired] = useState(() => {
    const expired = sessionStorage.getItem(SESSION_EXPIRED_KEY) === '1'
    sessionStorage.removeItem(SESSION_EXPIRED_KEY)
    return expired
  })
  const registrationMessage =
    location.state?.message || (sessionExpired ? 'Your session has ended. Please sign in again.' : '')

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    dispatch(clearError())

    const result = await dispatch(loginThunk({
      email: form.email.trim(),
      password: form.password
    }))

    if (loginThunk.fulfilled.match(result)) {
      const nextPath =
        typeof location.state?.from === 'string' ? location.state.from : '/'
      navigate(nextPath, { replace: true })
    }
  }

  return (
    <>
      <header className="mb-7">
        <p className="mb-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[.16em] text-[var(--ink-soft)]">
          <span className="h-px w-11 bg-current" aria-hidden="true" />
          Your ORLA account
        </p>
        <h2 className="font-[Inter_Tight,Inter,sans-serif] text-[clamp(40px,4.5vw,58px)] font-semibold leading-none tracking-[-.045em]">Welcome <em className="font-[Instrument_Serif,Georgia,serif] font-normal italic text-[var(--clay)]">back.</em></h2>
        <p className="mt-3 text-[13px] leading-relaxed text-[var(--ink-soft)]">Sign in to revisit your saved pieces and orders.</p>
      </header>

      {registrationMessage && (
        <p className="mb-5 border border-[var(--status-success)]/25 bg-[var(--status-success)]/10 px-4 py-3 text-[13px] text-[var(--status-success)]" role="status">
          {registrationMessage}
        </p>
      )}

      <form className="mt-7 grid gap-[9px]" onSubmit={handleSubmit}>
        <Input
          id="login-email"
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          maxLength={254}
          value={form.email}
          onChange={handleChange}
          required
        />

        <Input
          id="login-password"
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          maxLength={128}
          value={form.password}
          onChange={handleChange}
          required
        />

        <p className="text-right text-[12px]">
          <Link
            className="font-medium text-[var(--ink-soft)] underline decoration-[var(--line)] underline-offset-4 hover:text-[var(--clay)]"
            to="/forgot-password"
          >
            Forgot password?
          </Link>
        </p>

        {error && (
          <p className="border border-[var(--status-danger)]/25 bg-[var(--status-danger)]/10 px-4 py-3 text-[13px] text-[var(--status-danger)]" role="alert">
            {error}
          </p>
        )}

        <button className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center bg-[var(--ink)] px-5 text-[12px] font-semibold uppercase tracking-[.1em] text-[var(--ivory)] transition-colors hover:bg-[var(--clay)] disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
        <div className="my-2 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[.12em] text-[var(--ink-soft)]">
          <span className="h-px flex-1 bg-[var(--line)]" aria-hidden="true" />
          or
          <span className="h-px flex-1 bg-[var(--line)]" aria-hidden="true" />
        </div>
        <GoogleAuthButton />
      </form>

      <p className="mt-[22px] text-center text-xs text-[var(--ink-soft)]">
        New to ORLA? <Link className="font-semibold text-[var(--ink)] underline decoration-[var(--clay)] underline-offset-4 hover:text-[var(--clay)]" to="/register">Create an account</Link>
      </p>
    </>
  )
}

export default LoginForm

