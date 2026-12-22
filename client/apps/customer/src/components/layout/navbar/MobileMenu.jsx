import { Link, NavLink } from 'react-router-dom'
import { ChevronRight, LogOut } from 'lucide-react'
import { Button, Drawer, ThemeToggle } from '@shared/components/ui'
import { resizedImage } from '@shared/utils/image.js'
import Avatar from '../../common/Avatar.jsx'

const pages = [['Shop all', '/collection'], ['About', '/about'], ['FAQ', '/faq'], ['Contact', '/contact']]
const help = [['Shipping', '/shipping'], ['Returns', '/returns'], ['Size guide', '/size-guide'], ['Privacy', '/privacy'], ['Terms', '/terms']]

// Slide-in menu for phones and tablets.
const MobileMenu = ({ open, onClose, tree, user, dashboard, onLogout, loggingOut, error }) => (
  <Drawer open={open} onClose={onClose} title='Menu' side='left' footer={
    <div className='space-y-2'>
      <div className='flex items-center justify-between text-sm text-fg-muted'><span>Appearance</span><ThemeToggle /></div>
      {error && <p role='alert' className='text-xs text-danger-500'>{error}</p>}
      {dashboard && <Button as='a' href={dashboard.to} variant='outline' className='w-full'>{dashboard.label}</Button>}
      {user && <Button variant='ghost' className='w-full' loading={loggingOut} leftIcon={<LogOut className='size-4' />} onClick={onLogout}>Log out</Button>}
    </div>
  }>
    <Link to={user ? '/profile' : '/login'} onClick={onClose} className='focus-ring mb-5 flex items-center gap-3 rounded-ui-lg bg-fg p-3.5 text-canvas'>
      <Avatar src={user?.avatar} name={user?.name || 'Guest'} className='size-11 shrink-0' />
      <span className='min-w-0 flex-1'>
        <span className='block truncate text-sm font-semibold'>{user ? `Hello, ${user.name?.split(' ')[0] || 'there'}` : 'Welcome to ORLA'}</span>
        <span className='block text-xs opacity-70'>{user ? 'View my profile' : 'Sign in or create account'}</span>
      </span>
      <ChevronRight aria-hidden='true' className='size-4' />
    </Link>

    <nav aria-label='Mobile navigation'>
      <div className='grid grid-cols-2 gap-3'>
        {tree.slice(0, 2).map(c => (
          <NavLink key={c._id} to={`/collection/${c.path}`} onClick={onClose} className='group relative isolate flex h-36 items-end overflow-hidden rounded-ui-lg bg-neutral-800 p-3 text-snow'>
            {(c.mainImage || c.bannerImage) && <img src={resizedImage(c.mainImage || c.bannerImage, 480)} alt='' loading='lazy' className='absolute inset-0 -z-10 size-full object-cover transition-transform duration-500 group-hover:scale-105' />}
            <span aria-hidden='true' className='absolute inset-0 -z-10 bg-gradient-to-t from-night/75 to-transparent' />
            <span className='font-heading text-lg font-semibold'>{c.name}</span>
          </NavLink>
        ))}
      </div>
      <ul className='mt-3 divide-y divide-border overflow-hidden rounded-ui-lg border border-border'>
        {[...tree.slice(2).map(c => [c.name, `/collection/${c.path}`]), ...pages].map(([label, to]) => (
          <li key={to}>
            <NavLink to={to} end onClick={onClose} className={({ isActive }) => `flex min-h-12 items-center justify-between px-4 text-sm font-medium transition-ui hover:bg-surface-sunken ${isActive ? 'text-primary' : 'text-fg'}`}>
              {label}<ChevronRight aria-hidden='true' className='size-4 text-fg-subtle' />
            </NavLink>
          </li>
        ))}
      </ul>
      <p className='pb-3 pt-6 text-xs font-semibold uppercase tracking-[0.16em] text-primary'>Help &amp; info</p>
      <div className='flex flex-wrap gap-2'>
        {help.map(([label, to]) => <NavLink key={to} to={to} onClick={onClose} className='rounded-full border border-border-strong px-3.5 py-1.5 text-sm text-fg transition-ui hover:bg-surface-sunken'>{label}</NavLink>)}
      </div>
    </nav>
  </Drawer>
)

export default MobileMenu
