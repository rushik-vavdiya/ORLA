import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getUnansweredContactCount } from '@shared/api/contact.api.js'

// Dispatched on window after a reply is sent, so the sidebar count updates
export const CONTACTS_CHANGED = 'contacts-changed'

// How many contact messages still wait for a reply
const useUnansweredContacts = () => {
  const [count, setCount] = useState(0)
  const { pathname } = useLocation()

  // Loaded again on every page change, so new messages show up
  useEffect(() => {
    const load = () => {
      getUnansweredContactCount()
        .then(response => setCount(response.data.data.count))
        .catch(() => {}) // the badge is only a hint
    }

    load()
    window.addEventListener(CONTACTS_CHANGED, load)
    return () => window.removeEventListener(CONTACTS_CHANGED, load)
  }, [pathname])

  return count
}

export default useUnansweredContacts
