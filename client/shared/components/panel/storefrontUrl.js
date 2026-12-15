// The live website. In production every app shares one domain, so "/" is the
// storefront; in development the storefront runs on the first Vite port.
export const storefrontUrl = import.meta.env.DEV
  ? `${window.location.protocol}//${window.location.hostname}:5173/`
  : '/'
