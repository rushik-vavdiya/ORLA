import { useLocation } from 'react-router-dom'
import ComingSoonPanel from '../../components/ui/ComingSoonPanel.jsx'
import { SELLER_BASE_PATH, sellerNavItems } from '../config/navigation.js'

// Shown for sidebar links whose page has not been built yet
const ComingSoonPage = () => {
  const { pathname } = useLocation()
  const item = sellerNavItems.find(navItem => pathname.startsWith(navItem.to) && !navItem.end)

  return (
    <ComingSoonPanel
      icon={item?.icon}
      title={item ? item.label : 'This page does not exist'}
      description={
        item
          ? `We are still building ${item.label.toLowerCase()}. It will appear here as soon as it is ready.`
          : 'The page you are looking for is not part of the seller dashboard. Check the address or go back to the dashboard.'
      }
      homePath={SELLER_BASE_PATH}
      homeLabel='Back to dashboard'
      notFound={!item}
    />
  )
}

export default ComingSoonPage
