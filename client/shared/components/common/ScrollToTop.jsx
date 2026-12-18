import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const ScrollToTop = () => {
  const { pathname, hash, state } = useLocation()

  useEffect(() => {
    if (state?.keepScroll) return // for example when filtering products

    if (hash) {
      const id = hash.slice(1)
      let tries = 0
      const scrollToTarget = () => {
        const target = document.getElementById(id)
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' })
          return
        }
        if (tries < 12) {
          tries += 1
          window.setTimeout(scrollToTarget, 50)
          return
        }
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      }
      scrollToTarget()
      return
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash, state])

  return null
}

export default ScrollToTop
