import { lazy } from 'react'

// Pages load their code when opened. After the first screen is idle, lighter
// pages are fetched one by one so the next click still opens quickly.
const loaders = new Set()
let preloading = false

export const lazyPage = (load, { preload = true } = {}) => {
  if (preload) loaders.add(load)
  return lazy(load)
}

// True while fetching ahead: a failure then must not reload the page
export const isPreloading = () => preloading

export const preloadPages = () => {
  if (navigator.connection?.saveData) return // the visitor asked to use less data

  const connectionType = navigator.connection?.effectiveType || ''
  if (connectionType.includes('2g')) return

  const loadQuietly = async () => {
    preloading = true
    for (const load of loaders) {
      await load().catch(() => {})
    }
    preloading = false
  }

  const start = () => {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => {
        loadQuietly()
      }, { timeout: 6000 })
      return
    }

    loadQuietly()
  }

  setTimeout(start, 3500)
}
