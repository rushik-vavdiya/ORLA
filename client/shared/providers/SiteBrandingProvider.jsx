import { useEffect, useLayoutEffect, useState } from 'react'
import { getPublicSiteSettings } from '../api/siteSettings.api.js'
import { SiteBrandingContext } from './SiteBrandingContext.js'
import {
  applySiteTheme,
  cacheSiteSettings,
  normalizeSiteSettings,
  readCachedSiteSettings,
  SITE_SETTINGS_CACHE_KEY
} from '../utils/siteBranding.js'

export const SiteBrandingProvider = ({ children }) => {
  const [settings, setSettings] = useState(readCachedSiteSettings)

  useLayoutEffect(() => {
    applySiteTheme(settings)
  }, [settings])

  useEffect(() => {
    let active = true

    getPublicSiteSettings()
      .then(response => {
        if (!active) return
        const freshSettings = cacheSiteSettings(response.data.data)
        setSettings(freshSettings)
      })
      .catch(error => {
        if (active) {
          console.error('Could not load storefront branding settings', error)
        }
      })

    const onStorage = event => {
      if (event.key !== SITE_SETTINGS_CACHE_KEY || !event.newValue) return

      try {
        setSettings(normalizeSiteSettings(JSON.parse(event.newValue)))
      } catch (error) {
        console.error('Could not read updated storefront branding settings', error)
      }
    }

    window.addEventListener('storage', onStorage)
    return () => {
      active = false
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return (
    <SiteBrandingContext.Provider value={settings}>
      {children}
    </SiteBrandingContext.Provider>
  )
}
