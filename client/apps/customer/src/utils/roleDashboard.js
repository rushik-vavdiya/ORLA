// Sellers, admins and delivery partners each have their own app. Their store
// profile stays at /profile; this is the link to their dashboard.
const dashboards = {
  seller: { label: 'Seller dashboard', to: '/seller' },
  admin: { label: 'Admin dashboard', to: '/admin' },
  delivery: { label: 'Delivery dashboard', to: '/delivery' }
}

export const dashboardFor = role => dashboards[role] || null
