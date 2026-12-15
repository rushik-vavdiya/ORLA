import ComingSoonRoute from '@shared/components/panel/ComingSoonRoute.jsx'
import { ADMIN_BASE_PATH, adminNavItems } from '../config/navigation.js'

const ComingSoonPage = () => (
  <ComingSoonRoute navItems={adminNavItems} basePath={ADMIN_BASE_PATH} panelName='admin panel' />
)

export default ComingSoonPage
