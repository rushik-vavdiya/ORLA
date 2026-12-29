import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import './styles/index.css'
import favicon from './assets/images/favicon.svg'
import { store } from './redux/store.js'
import { SESSION_EXPIRED_KEY, setAuthListeners } from './api/client.js'
import { clearAuthState } from './redux/slices/auth.slice.js'
import { refreshThunk } from './redux/thunks/auth.thunk.js'
import { installImageFallback } from './utils/imageFallback.js'
import { reloadOnOldFiles } from './utils/reloadOnOldFiles.js'
import { preloadPages } from './utils/lazyPage.js'
import ErrorBoundary from './components/common/ErrorBoundary.jsx'
import { hydrateRates, loadRates } from './utils/formatPrice.js'
import { keepSocketInStepWithLogin } from './utils/socket.js'

// Every app (customer, seller, admin) starts the same way
export const startApp = async App => {
  const icon = document.createElement('link')
  icon.rel = 'icon'
  icon.type = 'image/svg+xml'
  icon.href = favicon
  document.head.appendChild(icon)

  installImageFallback()
  reloadOnOldFiles()

  // Keep Redux in step when the api layer renews the token on its own
  setAuthListeners({
    onRefreshed: (result) =>
      store.dispatch({ type: 'auth/refresh/fulfilled', payload: result }),
    // The refresh token expired or was revoked: sign out and go to the login page
    onExpired: () => {
      const wasSignedIn = Boolean(store.getState().auth.user)

      store.dispatch(clearAuthState())

      if (wasSignedIn && !['/login', '/register'].includes(window.location.pathname)) {
        sessionStorage.setItem(SESSION_EXPIRED_KEY, '1')
        window.location.assign('/login')
      }
    }
  })

  // Validates / renews only when the access token is missing or near expiry.
  // A still-valid access token keeps you logged in; the timer renews it later.
  store.dispatch(refreshThunk())

  // Live updates: connect while someone is signed in
  keepSocketInStepWithLogin(store)

  // Turn off the browser's saved-value suggestion dropdown on every text field.
  // Done once for the whole site so no single input has to remember it.
  document.addEventListener('focusin', (event) => {
    const field = event.target
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return
    field.setAttribute('autocomplete', field.type === 'password' ? 'new-password' : 'off')
    field.form?.setAttribute('autocomplete', 'off')
  })

  // Saved rates paint immediately; a missing cache fills in after first paint
  hydrateRates()
  loadRates()

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Provider store={store}>
        <ErrorBoundary>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ErrorBoundary>
      </Provider>
    </StrictMode>,
  )

  // Fixed boot overlay is outside #root; remove it once React has painted
  document.getElementById('boot')?.remove()

  preloadPages()
}
