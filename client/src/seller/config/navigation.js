import { FiBox, FiGrid, FiShoppingCart } from 'react-icons/fi'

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
    items: [{ label: 'Products', to: `${SELLER_BASE_PATH}/products`, icon: FiBox }]
  },
  {
    title: 'Sales',
    items: [{ label: 'Orders', to: `${SELLER_BASE_PATH}/orders`, icon: FiShoppingCart }]
  }
]

// Used by the header to show the title of the current page
export const sellerNavItems = sellerNavigation.flatMap(group => group.items)
