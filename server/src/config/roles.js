// ============================================================
//  ALL ROLE NAMES LIVE HERE (copied from the Auth starter).
//  Keep the values the same as client/shared/config/roles.js.
// ============================================================
export const ROLES = {
  CUSTOMER: "customer",
  SELLER: "seller",
  ADMIN: "admin",
  DELIVERY: "delivery",
};

export const ROLE_LIST = Object.values(ROLES);

// Roles a visitor can pick on the sign-up form.
// Sellers and delivery partners sign up as customers, then apply.
export const SIGNUP_ROLES = [ROLES.CUSTOMER];
