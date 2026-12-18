import { Api, multipartConfig } from './client.js'

export const getPublicSiteSettings = () => Api.get('/site-settings')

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
