import { isPreloading } from './lazyPage.js'

const KEY = 'orla.reloadedAt'

// After a new deploy, an open tab asks for page files that no longer exist.
// Loading the page again gets the new files.
export const reloadOnOldFiles = () => {
  window.addEventListener('vite:preloadError', () => {
    if (isPreloading()) return

    const last = Number(sessionStorage.getItem(KEY) || 0)
    if (Date.now() - last < 10000) return // do not reload again and again

    sessionStorage.setItem(KEY, String(Date.now()))
    window.location.reload()
  })
}
