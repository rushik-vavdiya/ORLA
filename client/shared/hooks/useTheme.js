import { useCallback, useEffect, useState } from 'react'

const KEY = 'orla-theme'

const initial = () => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch { /* private mode */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

// Light/dark preference for the storefront. Saved in localStorage and set on <html>.
export const useTheme = () => {
  const [theme, setTheme] = useState(initial)

  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : ''
  }, [theme])

  const toggle = useCallback(() => setTheme(t => {
    const next = t === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem(KEY, next) } catch { /* keep for this visit only */ }
    return next
  }), [])

  return { theme, toggle }
}
