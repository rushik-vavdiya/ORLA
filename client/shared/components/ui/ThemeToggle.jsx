import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme.js'
import IconButton from './IconButton.jsx'

// Light/dark switch with a remembered choice.
const ThemeToggle = ({ className }) => {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return (
    <IconButton label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle} className={className}>
      {dark ? <Sun className='size-5' /> : <Moon className='size-5' />}
    </IconButton>
  )
}

export default ThemeToggle
