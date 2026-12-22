import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { cn } from '@shared/utils/cn.js'
import MegaMenu from './MegaMenu.jsx'

const staticLinks = [
  ['Shop all', '/collection'],
  ['About', '/about'],
  ['FAQ', '/faq'],
  ['Contact', '/contact']
]

const linkClass = 'focus-ring relative inline-flex h-full items-center gap-1 px-4 text-[13px] font-medium uppercase tracking-[0.08em] text-fg transition-ui hover:text-primary'

// Category links with a mega menu on hover/focus, then the plain links.
const DesktopNav = ({ tree }) => {
  const [openId, setOpenId] = useState(null)
  const open = tree.find(c => c._id === openId)

  return (
    <nav aria-label='Primary navigation' className='hidden h-full lg:block' onMouseLeave={() => setOpenId(null)} onKeyDown={e => e.key === 'Escape' && setOpenId(null)}>
      <ul className='flex h-full items-center'>
        {tree.map(category => (
          <li key={category._id} className='h-full' onMouseEnter={() => setOpenId(category._id)}>
            <Link to={`/collection/${category.path}`} aria-expanded={openId === category._id} onFocus={() => setOpenId(category._id)} className={cn(linkClass, openId === category._id && 'text-primary')}>
              {category.name}
              {category.children.length > 0 && <ChevronDown aria-hidden='true' className={cn('size-3.5 transition-ui', openId === category._id && 'rotate-180')} />}
            </Link>
          </li>
        ))}
        {staticLinks.map(([label, to]) => (
          <li key={label} className='h-full' onMouseEnter={() => setOpenId(null)}><Link to={to} className={linkClass}>{label}</Link></li>
        ))}
      </ul>
      <AnimatePresence>
        {open && open.children.length > 0 && <MegaMenu key={open._id} category={open} onNavigate={() => setOpenId(null)} />}
      </AnimatePresence>
    </nav>
  )
}

export default DesktopNav
