import { Link, useNavigate } from 'react-router-dom'
import { LayoutDashboard, LogOut, User } from 'lucide-react'
import { Dropdown } from '@shared/components/ui'
import Avatar from '../../common/Avatar.jsx'

const buttonClass = 'focus-ring grid size-10 place-items-center rounded-full transition-ui hover:bg-surface-sunken'

// Account button: sign-in link for guests, a dropdown (profile, dashboard, log out) for users.
const UserMenu = ({ user, dashboard, onLogout }) => {
  const navigate = useNavigate()

  if (!user) {
    return <Link to='/login' aria-label='Sign in' className={`${buttonClass} hidden sm:grid`}><User aria-hidden='true' className='size-5' /></Link>
  }

  const items = [
    { label: 'My profile', icon: User, onSelect: () => navigate('/profile') },
    // The dashboards are other apps, so this is a full page load
    dashboard && { label: dashboard.label, icon: LayoutDashboard, onSelect: () => window.location.assign(dashboard.to) },
    { divider: true },
    { label: 'Log out', icon: LogOut, onSelect: onLogout }
  ].filter(Boolean)

  return (
    <Dropdown
      className='hidden sm:inline-block'
      items={items}
      trigger={() => (
        <button type='button' aria-label='Account menu' className={buttonClass}>
          <Avatar src={user.avatar} name={user.name} className='size-8 text-xs' />
        </button>
      )}
    />
  )
}

export default UserMenu
