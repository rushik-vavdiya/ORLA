import PanelLayout from '@shared/layouts/PanelLayout.jsx'
import {
  DELIVERY_BASE_PATH,
  deliveryNavigation,
  deliveryNavItems
} from '../config/navigation.js'

const DeliveryLayout = () => (
  <PanelLayout
    navigation={deliveryNavigation}
    navItems={deliveryNavItems}
    label='Delivery'
    homePath={DELIVERY_BASE_PATH}
  />
)

export default DeliveryLayout
