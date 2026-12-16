import {
  FiBox,
  FiBriefcase,
  FiGrid,
  FiMail,
  FiMessageCircle,
  FiSend,
  FiSettings,
  FiStar,
  FiShoppingCart,
  FiTag,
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
      { label: 'Customers', to: `${ADMIN_BASE_PATH}/customers`, icon: FiUsers },
      // badge: the name of the count to show next to the link (see AdminSidebar)
      { label: 'Sellers', to: `${ADMIN_BASE_PATH}/sellers`, icon: FiBriefcase, badge: 'pendingSellers' }
    ]
  },
  {
    title: 'System',
    items: [
      { label: 'Live chat', to: `${ADMIN_BASE_PATH}/chats`, icon: FiMessageCircle, badge: 'unreadChats' },
      { label: 'Contact messages', to: `${ADMIN_BASE_PATH}/contacts`, icon: FiMail },
      { label: 'Newsletter signups', to: `${ADMIN_BASE_PATH}/newsletter`, icon: FiSend },
      { label: 'Reviews', to: `${ADMIN_BASE_PATH}/reviews`, icon: FiStar },
      { label: 'Settings', to: `${ADMIN_BASE_PATH}/settings`, icon: FiSettings }
    ]
  }
]

// Used by the header to show the title of the current page
export const adminNavItems = adminNavigation.flatMap(group => group.items)
