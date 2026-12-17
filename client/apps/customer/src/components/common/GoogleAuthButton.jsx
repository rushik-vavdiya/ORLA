import { useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import { useLocation, useNavigate } from 'react-router-dom'
import { clearError } from '@shared/redux/slices/auth.slice.js'
import { googleLoginThunk } from '@shared/redux/thunks/auth.thunk.js'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

// Loads Google's sign-in script once and shares it between buttons
let scriptPromise = null

const loadGoogleScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve()

  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = GOOGLE_SCRIPT_SRC
      script.async = true
      script.onload = resolve
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('Google sign-in failed to load'))
      }
      document.head.appendChild(script)
    })
  }

  return scriptPromise
}

// Google draws the button itself; we only receive the signed ID token and
// send it to our own backend, which verifies it and starts the usual session.
const GoogleAuthButton = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined

    let cancelled = false
    const nextPath =
      typeof location.state?.from === 'string' ? location.state.from : '/'

    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonRef.current) return

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async ({ credential }) => {
            dispatch(clearError())
            const result = await dispatch(googleLoginThunk(credential))

            if (googleLoginThunk.fulfilled.match(result)) {
              navigate(nextPath, { replace: true })
            }
          }
        })

        window.google.accounts.id.renderButton(buttonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'center',
          width: Math.min(buttonRef.current.offsetWidth || 360, 400)
        })
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [dispatch, location.state, navigate])

  // No client ID configured: hide the button instead of showing a dead one
  if (!GOOGLE_CLIENT_ID) return null

  return <div ref={buttonRef} className='flex min-h-[44px] w-full justify-center' />
}

export default GoogleAuthButton
