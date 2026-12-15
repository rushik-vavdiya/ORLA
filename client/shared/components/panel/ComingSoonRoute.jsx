import { useLocation } from 'react-router-dom'
import ComingSoonPanel from '../common/ComingSoonPanel.jsx'

// Shown for sidebar links whose page has not been built yet
const ComingSoonRoute = ({ navItems, basePath, panelName }) => {
  const { pathname } = useLocation()
  const item = navItems.find(navItem => pathname.startsWith(navItem.to) && !navItem.end)

  return (
    <ComingSoonPanel
      icon={item?.icon}
      title={item ? item.label : 'This page does not exist'}
      description={
        item
          ? `We are still building ${item.label.toLowerCase()}. It will appear here as soon as it is ready.`
          : `The page you are looking for is not part of the ${panelName}. Check the address or go back to the dashboard.`
      }
      homePath={basePath}
      homeLabel='Back to dashboard'
      notFound={!item}
    />
  )
}

export default ComingSoonRoute
