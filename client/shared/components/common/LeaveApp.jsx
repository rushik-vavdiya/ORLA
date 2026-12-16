import { useEffect } from 'react'
import Loader from './Loader.jsx'

const KEY = 'orla.leftApp'
let leaving = false // React runs effects twice in development

// Coming back with the Back button can restore this page as it was
window.addEventListener('pageshow', () => { leaving = false })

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

  return <Loader className='min-h-screen' />
}

export default LeaveApp
