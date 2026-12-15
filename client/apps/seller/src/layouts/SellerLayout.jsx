import PanelLayout from '@shared/layouts/PanelLayout.jsx'
import { SELLER_BASE_PATH, sellerNavigation, sellerNavItems } from '../config/navigation.js'

const SellerLayout = () => (
  <PanelLayout
    navigation={sellerNavigation}
    navItems={sellerNavItems}
    label='Seller'
    homePath={SELLER_BASE_PATH}
  />
)

export default SellerLayout
