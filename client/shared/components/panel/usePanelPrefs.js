import { useCallback, useEffect, useState } from 'react'

const read = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}
const write = (key, value) => {
  try { localStorage.setItem(key, value) } catch { /* private mode: keep it for this visit only */ }
}

// Remembers the sidebar width and light/dark theme between visits.
export const usePanelPrefs = () => {
  const [collapsed, setCollapsed] = useState(() => read('orla-panel-collapsed', '0') === '1')
  const [theme, setTheme] = useState(() => read('orla-panel-theme', 'light'))

  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : ''
    return () => { document.documentElement.dataset.theme = '' }
  }, [theme])

  const toggleCollapsed = useCallback(() => setCollapsed(c => { write('orla-panel-collapsed', c ? '0' : '1'); return !c }), [])
  const toggleTheme = useCallback(() => setTheme(t => { const next = t === 'dark' ? 'light' : 'dark'; write('orla-panel-theme', next); return next }), [])

  return { collapsed, toggleCollapsed, theme, toggleTheme }
}
