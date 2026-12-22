import { ChevronRight } from 'lucide-react'
import { useLocation } from 'react-router-dom'

// "Admin › Catalog › Products": the role, the sidebar group, and the current page.
const PanelBreadcrumb = ({ roleLabel, navigation }) => {
  const { pathname } = useLocation()
  let found = null
  for (const group of navigation) {
    for (const item of group.items) {
      const match = item.end ? pathname === item.to : pathname.startsWith(item.to)
      if (match && (!found || item.to.length > found.item.to.length)) found = { group, item }
    }
  }
  const parts = [roleLabel, found && found.group.title !== 'Overview' ? found.group.title : null].filter(Boolean)

  return (
    <nav aria-label='Breadcrumb' className='hidden items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-fg-subtle sm:flex'>
      {parts.map((part, i) => (
        <span key={part} className='flex items-center gap-1'>{part}{i < parts.length - 1 && <ChevronRight aria-hidden='true' className='size-3' />}</span>
      ))}
    </nav>
  )
}

export default PanelBreadcrumb
