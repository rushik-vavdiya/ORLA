import { useEffect } from 'react'

const KEY = 'orla.leftApp'
let leaving = false // React runs effects twice in development

// Used for URLs that belong to another app (for example /login inside the
// seller app): load the page from the server, which opens the right app.
const LeaveApp = () => {
  useEffect(() => {
    if (leaving) return
    leaving = true

    const href = window.location.href
    const [lastHref, lastTime] = (sessionStorage.getItem(KEY) || '').split('|')

    // Stop here if the server sent us back to the same app, to avoid a reload loop
    if (lastHref === href && Date.now() - Number(lastTime) < 3000) {
      console.error(`No app serves ${href}. Check the server rewrite rules.`)
      return
    }

    sessionStorage.setItem(KEY, `${href}|${Date.now()}`)
    window.location.replace(href)
  }, [])

  return null
}

export default LeaveApp
