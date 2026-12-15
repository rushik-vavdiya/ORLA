import ComingSoonRoute from '@shared/components/panel/ComingSoonRoute.jsx'
import { SELLER_BASE_PATH, sellerNavItems } from '../config/navigation.js'

const ComingSoonPage = () => (
  <ComingSoonRoute navItems={sellerNavItems} basePath={SELLER_BASE_PATH} panelName='seller dashboard' />
)

export default ComingSoonPage
