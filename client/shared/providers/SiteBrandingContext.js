import { createContext, useContext } from 'react'

export const SiteBrandingContext = createContext({ logoUrl: '' })

export const useSiteBranding = () => useContext(SiteBrandingContext)
