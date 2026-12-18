import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useSiteBranding } from '../../providers/SiteBrandingContext.js'
import { applySeoMetadata } from '../../utils/siteSeo.js'

const PageSeo = ({ pageId, dynamic }) => {
  const { pathname } = useLocation()
  const { logoUrl, seo } = useSiteBranding()

  useEffect(() => {
    applySeoMetadata({ seo, logoUrl, pageId, pathname, dynamic })
  }, [seo, logoUrl, pageId, pathname, dynamic])

  return null
}

export default PageSeo
