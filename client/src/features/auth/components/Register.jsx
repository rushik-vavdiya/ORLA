import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import GoogleAuthButton from '../../../components/ui/GoogleAuthButton.jsx'
import Input from '../../../components/ui/Input.jsx'
import { clearError } from '../redux/auth.slice.js'
import { registerThunk } from '../redux/auth.thunk.js'

const Register = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading, error } = useSelector((state) => state.auth)
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [formError, setFormError] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    dispatch(clearError())

    if (form.password !== form.confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }

    const result = await dispatch(registerThunk({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password
    }))

    if (registerThunk.fulfilled.match(result)) {
      navigate('/login', {
        replace: true,
        state: { message: 'Account created successfully. Please sign in.' }
      })
    }
  }

  return (
    <>
      <header className="mb-7">
        <p className="mb-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[.16em] text-[var(--ink-soft)]">
          <span className="h-px w-11 bg-current" aria-hidden="true" />
          Join the ORLA community
        </p>
        <h2 className="font-[Inter_Tight,Inter,sans-serif] text-[clamp(40px,4.5vw,58px)] font-semibold leading-none tracking-[-.045em]">Make it <em className="font-[Instrument_Serif,Georgia,serif] font-normal italic text-[var(--clay)]">yours.</em></h2>
        <p className="mt-3 text-[13px] leading-relaxed text-[var(--ink-soft)]">Create an account to keep your saved pieces and orders close.</p>
      </header>

      <form className="mt-7 grid gap-[9px]" onSubmit={handleSubmit}>
        <Input
          id="register-name"
          label="Full name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Your name"
          minLength={2}
          maxLength={80}
          value={form.name}
          onChange={handleChange}
          required
        />

        <Input
          id="register-email"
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

        <div className="grid gap-3 min-[1024px]:grid-cols-2">
          <Input
            id="register-password"
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            minLength={8}
            maxLength={128}
            value={form.password}
            onChange={handleChange}
            required
          />

          <Input
            id="register-confirm-password"
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter password"
            minLength={8}
            maxLength={128}
            value={form.confirmPassword}
            onChange={handleChange}
            required
          />
        </div>

        {(formError || error) && (
          <p className="border border-[var(--status-danger)]/25 bg-[var(--status-danger)]/10 px-4 py-3 text-[13px] text-[var(--status-danger)]" role="alert">
            {formError || error}
          </p>
        )}

        <button className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center bg-[var(--ink)] px-5 text-[12px] font-semibold uppercase tracking-[.1em] text-[var(--ivory)] transition-colors hover:bg-[var(--clay)] disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>
        <div className="my-2 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[.12em] text-[var(--ink-soft)]">
          <span className="h-px flex-1 bg-[var(--line)]" aria-hidden="true" />
          or
          <span className="h-px flex-1 bg-[var(--line)]" aria-hidden="true" />
        </div>
        <GoogleAuthButton />
      </form>

      <p className="mt-[22px] text-center text-xs text-[var(--ink-soft)]">
        Already have an account? <Link className="font-semibold text-[var(--ink)] underline decoration-[var(--clay)] underline-offset-4 hover:text-[var(--clay)]" to="/login">Sign in</Link>
      </p>
    </>
  )
}

export default Register

