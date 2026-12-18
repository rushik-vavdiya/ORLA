import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useSiteBranding } from '../../providers/SiteBrandingContext.js'
import {
  applySeoMetadata,
  getPageSeoFallback,
  getSeoPageId
} from '../../utils/siteSeo.js'

const SiteSeoController = () => {
  const { pathname } = useLocation()
  const { logoUrl, seo, footer } = useSiteBranding()
  const pageId = getSeoPageId(pathname)
  const fallback = getPageSeoFallback(pageId)

  useEffect(() => {
    applySeoMetadata({
      seo,
      logoUrl,
      footer,
      pageId,
      pathname,
      dynamic: { title: fallback.title, description: fallback.description }
    })
  }, [seo, logoUrl, footer, pageId, pathname, fallback.title, fallback.description])

  return null
}

export default SiteSeoController
