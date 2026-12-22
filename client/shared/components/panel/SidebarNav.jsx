import { NavLink } from 'react-router-dom'
import { Tooltip } from '../ui/index.js'
import { cn } from '../../utils/cn.js'

const linkClass = ({ isActive }, collapsed) =>
  cn(
    'focus-ring group relative flex h-10 items-center gap-3 rounded-ui-md text-sm transition-ui',
    collapsed ? 'justify-center px-0' : 'px-3',
    isActive ? 'bg-surface-sunken font-medium text-fg before:absolute before:inset-y-2 before:-left-3 before:w-[3px] before:rounded-r before:bg-[var(--panel-accent)]' : 'text-fg-muted hover:bg-surface-sunken hover:text-fg'
  )

// Grouped links. Collapsed = icons only, with a tooltip on each.
const SidebarNav = ({ navigation, collapsed = false, badges = {}, onNavigate }) => (
  <nav aria-label='Sections' className={cn('flex-1 px-3 py-4', collapsed ? 'overflow-visible' : 'overflow-y-auto')}>
    {navigation.map(group => (
      <div key={group.title} className='mb-5 last:mb-0'>
        {collapsed
          ? <span aria-hidden='true' className='mx-auto mb-2 block h-px w-6 bg-border first-of-type:hidden' />
          : <p className='mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-subtle'>{group.title}</p>}
        <ul className='grid gap-0.5'>
          {group.items.map(({ label, to, icon: Icon, end, badge }) => {
            const count = badges[badge] || 0
            const link = (
              <NavLink to={to} end={end} onClick={onNavigate} aria-label={collapsed ? label : undefined} className={state => linkClass(state, collapsed)}>
                <Icon aria-hidden='true' className='size-[18px] shrink-0' />
                {!collapsed && <span className='truncate'>{label}</span>}
                {count > 0 && (
                  collapsed
                    ? <span aria-label={`${count} new`} className='absolute right-2 top-2 size-2 rounded-full bg-[var(--panel-accent)]' />
                    : <span className='ml-auto grid min-w-[22px] place-items-center rounded-full bg-[var(--panel-accent)] px-1.5 text-[11px] font-semibold leading-[22px] text-white'>{count > 99 ? '99+' : count}</span>
                )}
              </NavLink>
            )
            return <li key={to}>{collapsed ? <Tooltip content={label} side='right' className='flex w-full [&>a]:w-full'>{link}</Tooltip> : link}</li>
          })}
        </ul>
      </div>
    ))}
  </nav>
)

export default SidebarNav
