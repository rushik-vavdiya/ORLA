import { Api, cachedGet, multipartConfig } from './client.js'

export const getPublicSiteSettings = () =>
  cachedGet('/site-settings', { maxAge: 10 * 60 * 1000 })

export const updateSiteTheme = theme =>
  Api.patch('/site-settings', { theme })

export const updateSiteSeo = seo =>
  Api.patch('/site-settings/seo', { seo })

export const updateSiteFooter = footer =>
  Api.patch('/site-settings/footer', { footer })

export const uploadSiteLogo = file => {
  const formData = new FormData()
  formData.append('image', file)
  return Api.post('/site-settings/logo', formData, multipartConfig)
}
