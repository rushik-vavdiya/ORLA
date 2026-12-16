import {
  FiCheckCircle,
  FiClipboard,
  FiGrid,
  FiMapPin,
  FiCamera,
  FiTruck,
  FiUser
} from 'react-icons/fi'

export const DELIVERY_BASE_PATH = '/delivery'

export const deliveryNavigation = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', to: DELIVERY_BASE_PATH, icon: FiGrid, end: true }]
  },
  {
    title: 'Route',
    items: [
      { label: 'Scan label', to: `${DELIVERY_BASE_PATH}/scan`, icon: FiCamera },
      { label: 'Assignments', to: `${DELIVERY_BASE_PATH}/assignments`, icon: FiClipboard },
      { label: 'Out for delivery', to: `${DELIVERY_BASE_PATH}/out-for-delivery`, icon: FiTruck },
      { label: 'Completed', to: `${DELIVERY_BASE_PATH}/history`, icon: FiCheckCircle }
    ]
  },
  {
    title: 'Account',
    items: [
      { label: 'Profile', to: `${DELIVERY_BASE_PATH}/profile`, icon: FiUser },
      { label: 'Coverage area', to: `${DELIVERY_BASE_PATH}/coverage`, icon: FiMapPin }
    ]
  }
]

export const deliveryNavItems = deliveryNavigation.flatMap(group => group.items)
