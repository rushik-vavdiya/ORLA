import { FiBox, FiGrid, FiMessageCircle, FiPackage, FiShoppingCart, FiStar, FiUsers } from 'react-icons/fi'

// The sidebar is built from this list. To add a section, add one entry here
// and one route in SellerApp.jsx.
export const SELLER_BASE_PATH = '/seller'

export const sellerNavigation = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', to: SELLER_BASE_PATH, icon: FiGrid, end: true }]
  },
  {
    title: 'Catalog',
    items: [
      { label: 'Products', to: `${SELLER_BASE_PATH}/products`, icon: FiBox },
      { label: 'Inventory', to: `${SELLER_BASE_PATH}/inventory`, icon: FiPackage }
    ]
  },
  {
    title: 'Sales',
    items: [{ label: 'Orders', to: `${SELLER_BASE_PATH}/orders`, icon: FiShoppingCart }]
  },
  {
    title: 'Community',
    items: [
      { label: 'Store reviews', to: `${SELLER_BASE_PATH}/reviews/store`, icon: FiStar },
      { label: 'Product reviews', to: `${SELLER_BASE_PATH}/reviews/products`, icon: FiMessageCircle },
      { label: 'Followers', to: `${SELLER_BASE_PATH}/followers`, icon: FiUsers }
    ]
  }
]

// Used by the header to show the title of the current page
export const sellerNavItems = sellerNavigation.flatMap(group => group.items)
