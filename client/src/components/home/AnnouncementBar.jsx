import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Container from '../ui/Container.jsx'

const messages = [
  'The Winter Edit — up to 20% off selected pieces',
  'Five independent labels — one checkout',
  '60-day free returns, worldwide',
]

const AnnouncementBar = () => {
  const [messageIndex, setMessageIndex] = useState(0)
  const [fading, setFading] = useState(false)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const interval = window.setInterval(() => {
      setFading(true)
      window.setTimeout(() => {
        setMessageIndex((index) => (index + 1) % messages.length)
        setFading(false)
      }, 400)
    }, 4500)
    return () => window.clearInterval(interval)
  }, [])

  if (!visible) return null

  return (
    <div role="region" aria-label="Announcements" className="relative bg-[var(--ink)] font-[Inter,system-ui,sans-serif] text-[var(--ivory)]">
      <Container className="grid min-h-[42px] grid-cols-[1fr_auto_1fr] items-center gap-6 text-[12.5px] tracking-[.08em] max-[1100px]:grid-cols-1">
        <span className="opacity-70 max-[1100px]:hidden">Free shipping over $150 — one cart, many labels</span>
        <p aria-live="polite" className={`min-w-0 text-center text-[11.5px] font-medium uppercase tracking-[.14em] transition-opacity duration-300 max-[1100px]:px-8 max-[600px]:truncate max-[600px]:whitespace-nowrap max-[600px]:text-[10px] max-[600px]:tracking-[.08em] ${fading ? 'opacity-0' : 'opacity-100'}`}>{messages[messageIndex]}</p>
        <Link to="/?campaign=winter#campaign" className="justify-self-end pr-8 text-right text-[12px] transition-colors hover:text-[var(--stone)] max-[1100px]:hidden">Shop the edit&nbsp;↗</Link>
      </Container>
      <button type="button" onClick={() => setVisible(false)} aria-label="Dismiss announcement" className="absolute right-5 top-1/2 grid size-8 -translate-y-1/2 place-items-center text-xl leading-none opacity-70 transition-opacity hover:opacity-100 max-[600px]:right-2">×</button>
    </div>
  )
}

export default AnnouncementBar





