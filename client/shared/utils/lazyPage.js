import { lazy } from 'react'

// Pages load their code when opened. A moment after the site starts, the rest
// is fetched quietly, so the next click opens at once.
const loaders = new Set()
let preloading = false

export const lazyPage = load => {
  loaders.add(load)
  return lazy(load)
}

// True while fetching ahead: a failure then must not reload the page
export const isPreloading = () => preloading

export const preloadPages = () => {
  if (navigator.connection?.saveData) return // the visitor asked to use less data

  setTimeout(async () => {
    preloading = true
    await Promise.allSettled([...loaders].map(load => load()))
    preloading = false
  }, 2500)
}
