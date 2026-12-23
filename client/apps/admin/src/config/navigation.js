import {
  FiBox,
  FiBriefcase,
  FiCreditCard,
  FiGrid,
  FiLink2,
  FiImage,
  FiLayout,
  FiMail,
  FiSend,
  FiSettings,
  FiStar,
  FiShoppingCart,
  FiTag,
  FiTruck,
  FiUsers
} from 'react-icons/fi'

// The sidebar is built from this list. To add a section, add one entry here
// and one route in AdminApp.jsx.
export const ADMIN_BASE_PATH = '/admin'

export const adminNavigation = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', to: ADMIN_BASE_PATH, icon: FiGrid, end: true }]
  },
  {
    title: 'Catalog',
    items: [
      { label: 'Products', to: `${ADMIN_BASE_PATH}/products`, icon: FiBox },
      { label: 'Categories', to: `${ADMIN_BASE_PATH}/categories`, icon: FiTag }
    ]
  },
  {
    title: 'Sales',
    items: [
      { label: 'Orders', to: `${ADMIN_BASE_PATH}/orders`, icon: FiShoppingCart },
      { label: 'Payments', to: `${ADMIN_BASE_PATH}/payments`, icon: FiCreditCard },
      { label: 'Customers', to: `${ADMIN_BASE_PATH}/customers`, icon: FiUsers },
      // badge: the name of the count to show next to the link (see AdminSidebar)
      { label: 'Sellers', to: `${ADMIN_BASE_PATH}/sellers`, icon: FiBriefcase, badge: 'pendingSellers' },
      { label: 'Delivery', to: `${ADMIN_BASE_PATH}/delivery`, icon: FiTruck, badge: 'pendingDelivery' }
    ]
  },
  {
    title: 'System',
    items: [
      { label: 'Contact messages', to: `${ADMIN_BASE_PATH}/contacts`, icon: FiMail, badge: 'unansweredContacts' },
      { label: 'Newsletter signups', to: `${ADMIN_BASE_PATH}/newsletter`, icon: FiSend },
      { label: 'Email templates', to: `${ADMIN_BASE_PATH}/email-templates`, icon: FiLayout },
      { label: 'Reviews', to: `${ADMIN_BASE_PATH}/reviews`, icon: FiStar },
      { label: 'CRM connection', to: `${ADMIN_BASE_PATH}/crm`, icon: FiLink2 },
      { label: 'Settings', to: `${ADMIN_BASE_PATH}/settings`, icon: FiSettings }
    ]
  }
]

// Used by the header to show the title of the current page
export const adminNavItems = adminNavigation.flatMap(group => group.items)
