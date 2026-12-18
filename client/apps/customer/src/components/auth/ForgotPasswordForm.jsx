import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Input from '../common/Input.jsx'
import {
  forgotPassword,
  resetPassword,
  verifyResetOtp
} from '@shared/api/auth.api.js'

const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || 'Something went wrong'

const ForgotPasswordForm = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const handleSendOtp = async (event) => {
    event.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)

    try {
      await forgotPassword(email.trim())
      setInfo('We sent a 6-digit code to your email.')
      setStep(2)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (event) => {
    event.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)

    try {
      await verifyResetOtp({ email: email.trim(), otp: otp.trim() })
      setInfo('Code verified. Choose a new password.')
      setStep(3)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (event) => {
    event.preventDefault()
    setError('')
    setInfo('')

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    if (password !== confirmPassword) {
      setError('Password and confirm password do not match')
      return
    }

    setLoading(true)

    try {
      await resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        password,
        confirmPassword
      })
      navigate('/login', {
        replace: true,
        state: { message: 'Password updated. Please sign in with your new password.' }
      })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <header className="mb-7">
        <p className="mb-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[.16em] text-[var(--ink-soft)]">
          <span className="h-px w-11 bg-current" aria-hidden="true" />
          Reset your password
        </p>
        <h2 className="font-[Inter_Tight,Inter,sans-serif] text-[clamp(40px,4.5vw,58px)] font-semibold leading-none tracking-[-.045em]">
          Forgot <em className="font-[Instrument_Serif,Georgia,serif] font-normal italic text-[var(--clay)]">password?</em>
        </h2>
        <p className="mt-3 text-[13px] leading-relaxed text-[var(--ink-soft)]">
          {step === 1 && 'Enter the email on your ORLA account. We will send a one-time code.'}
          {step === 2 && 'Enter the 6-digit code we emailed you.'}
          {step === 3 && 'Set a new password for your account.'}
        </p>
      </header>

      {info && (
        <p className="mb-5 border border-[var(--status-success)]/25 bg-[var(--status-success)]/10 px-4 py-3 text-[13px] text-[var(--status-success)]" role="status">
          {info}
        </p>
      )}

      {step === 1 && (
        <form className="mt-7 grid gap-[9px]" onSubmit={handleSendOtp}>
          <Input
            id="forgot-email"
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          {error && (
            <p className="border border-[var(--status-danger)]/25 bg-[var(--status-danger)]/10 px-4 py-3 text-[13px] text-[var(--status-danger)]" role="alert">
              {error}
            </p>
          )}

          <button
            className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center bg-[var(--ink)] px-5 text-[12px] font-semibold uppercase tracking-[.1em] text-[var(--ivory)] transition-colors hover:bg-[var(--clay)] disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Sending…' : 'Send OTP'}
          </button>
        </form>
      )}

      {step === 2 && (
        <form className="mt-7 grid gap-[9px]" onSubmit={handleVerifyOtp}>
          <Input
            id="forgot-otp"
            label="One-time code"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            maxLength={6}
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />

          {error && (
            <p className="border border-[var(--status-danger)]/25 bg-[var(--status-danger)]/10 px-4 py-3 text-[13px] text-[var(--status-danger)]" role="alert">
              {error}
            </p>
          )}

          <button
            className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center bg-[var(--ink)] px-5 text-[12px] font-semibold uppercase tracking-[.1em] text-[var(--ivory)] transition-colors hover:bg-[var(--clay)] disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={loading || otp.length !== 6}
          >
            {loading ? 'Checking…' : 'Verify OTP'}
          </button>

          <button
            type="button"
            className="text-[12px] font-medium text-[var(--ink-soft)] underline underline-offset-4 hover:text-[var(--clay)]"
            onClick={() => {
              setStep(1)
              setOtp('')
              setError('')
              setInfo('')
            }}
          >
            Use a different email
          </button>
        </form>
      )}

      {step === 3 && (
        <form className="mt-7 grid gap-[9px]" onSubmit={handleResetPassword}>
          <Input
            id="forgot-password"
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <Input
            id="forgot-confirm-password"
            label="Confirm new password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Repeat your new password"
            maxLength={128}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />

          {error && (
            <p className="border border-[var(--status-danger)]/25 bg-[var(--status-danger)]/10 px-4 py-3 text-[13px] text-[var(--status-danger)]" role="alert">
              {error}
            </p>
          )}

          <button
            className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center bg-[var(--ink)] px-5 text-[12px] font-semibold uppercase tracking-[.1em] text-[var(--ivory)] transition-colors hover:bg-[var(--clay)] disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Updating…' : 'Update password'}
          </button>
        </form>
      )}

      <p className="mt-[22px] text-center text-xs text-[var(--ink-soft)]">
        Remembered it?{' '}
        <Link className="font-semibold text-[var(--ink)] underline decoration-[var(--clay)] underline-offset-4 hover:text-[var(--clay)]" to="/login">
          Back to sign in
        </Link>
      </p>
    </>
  )
}

export default ForgotPasswordForm
