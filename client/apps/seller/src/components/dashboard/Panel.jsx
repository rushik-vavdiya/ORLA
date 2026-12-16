import { Link } from 'react-router-dom'

export const cardClass =
  'border border-line bg-white shadow-[0_1px_2px_rgba(23,22,20,0.04),0_8px_24px_-16px_rgba(23,22,20,0.12)]'

export const PanelLink = ({ to, children }) => (
  <Link to={to} className='text-xs font-semibold text-clay transition-colors hover:text-ink'>
    {children}
  </Link>
)

// A white box with a title, used by every part of the dashboard
const Panel = ({ title, subtitle, action, children, className = '' }) => (
  <section className={`min-w-0 overflow-hidden ${cardClass} ${className}`}>
    <header className='flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4'>
      <div>
        <h2 className='font-display font-semibold tracking-[-0.01em]'>{title}</h2>
        {subtitle && <p className='mt-1 text-xs text-ink-soft'>{subtitle}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>
)

export default Panel
