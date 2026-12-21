// ============================================================
//  ALL ROLE NAMES LIVE HERE (copied from the Auth starter).
//  Keep the values the same as server/src/config/roles.js.
// ============================================================
export const ROLES = {
  CUSTOMER: 'customer',
  SELLER: 'seller',
  ADMIN: 'admin',
  DELIVERY: 'delivery'
}

// What the site shows for each role (home = page after login in the store)
export const ROLE_INFO = {
  [ROLES.CUSTOMER]: { label: 'Customer', signupText: 'To shop on ORLA', home: '/' },
  [ROLES.SELLER]: { label: 'Seller', home: '/' },
  [ROLES.ADMIN]: { label: 'Admin', home: '/' },
  [ROLES.DELIVERY]: { label: 'Delivery partner', home: '/' }
}

export const ROLE_LIST = Object.values(ROLES)

// Roles a visitor can pick on the sign-up form.
// Sellers and delivery partners sign up as customers, then apply.
export const SIGNUP_ROLES = [ROLES.CUSTOMER]

export const roleLabel = (role) => ROLE_INFO[role]?.label || role
