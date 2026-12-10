import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { store } from './app/store.js'
import { SESSION_EXPIRED_KEY, setAuthListeners } from './app/api.js'
import { clearAuthState } from './features/auth/redux/auth.slice.js'
import { refreshThunk } from './features/auth/redux/auth.thunk.js'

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

store.dispatch(refreshThunk())

// Turn off the browser's saved-value suggestion dropdown on every text field.
// Done once for the whole site so no single input has to remember it.
document.addEventListener('focusin', (event) => {
  const field = event.target
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return
  field.setAttribute('autocomplete', field.type === 'password' ? 'new-password' : 'off')
  field.form?.setAttribute('autocomplete', 'off')
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
