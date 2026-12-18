import {
  deleteFromCloudinary,
  uploadToCloudinary
} from '../upload/upload.service.js'
import SiteSettings from './site-settings.model.js'

const SETTINGS_KEY = 'storefront'

const findOrCreateSettings = () =>
  SiteSettings.findOneAndUpdate(
    { key: SETTINGS_KEY },
    { $setOnInsert: { key: SETTINGS_KEY } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )

const toPublicSettings = settings => {
  const colors =
    settings.theme?.colors?.toObject?.() ||
    settings.theme?.colors ||
    {}
  const seo =
    settings.seo?.toObject?.({ flattenMaps: true }) ||
    settings.seo ||
    {}
  const footer =
    settings.footer?.toObject?.() ||
    settings.footer ||
    {}
  const socials =
    footer.socials?.toObject?.() ||
    footer.socials ||
    {}

  return {
    logoUrl: settings.logoUrl || '',
    theme: {
      preset: settings.theme?.preset || 'orla',
      colors: {
        ivory: colors.ivory || '#F6F2EB',
        white: colors.white || '#FFFFFF',
        ink: colors.ink || '#171614',
        stone: colors.stone || '#DDD4C7',
        clay: colors.clay || '#9A4E32',
        clayLight: colors.clayLight || '#D49370'
      }
    },
    seo: {
      siteUrl: seo.siteUrl || process.env.FRONTEND_URL || '',
      siteName: seo.siteName || 'ORLA',
      defaultTitle: seo.defaultTitle || 'Independent fashion marketplace',
      titleTemplate: seo.titleTemplate || '{{title}} | {{siteName}}',
      description:
        seo.description ||
        'Discover independent fashion labels and considered pieces for women and men at ORLA.',
      keywords: seo.keywords || '',
      socialImage: seo.socialImage || '',
      author: seo.author || '',
      robotsPolicy: seo.robotsPolicy || 'index,follow',
      ogLocale: seo.ogLocale || 'en_US',
      twitterHandle: seo.twitterHandle || '',
      twitterCreator: seo.twitterCreator || '',
      facebookAppId: seo.facebookAppId || '',
      googleSiteVerification: seo.googleSiteVerification || '',
      bingSiteVerification: seo.bingSiteVerification || '',
      yandexSiteVerification: seo.yandexSiteVerification || '',
      pinterestSiteVerification: seo.pinterestSiteVerification || '',
      pages: seo.pages || {}
    },
    footer: {
      supportDescription:
        footer.supportDescription ??
        'Help with orders, returns and sizing from every store.',
      contactEmail: footer.contactEmail ?? '',
      contactPhone: footer.contactPhone ?? '',
      businessHours: footer.businessHours ?? 'Mon - Fri 09:00 - 18:00\nSat 10:00 - 16:00',
      locationName: footer.locationName ?? '',
      address: footer.address ?? '',
      mapUrl: footer.mapUrl ?? '',
      socials: {
        instagram: socials.instagram ?? '',
        youtube: socials.youtube ?? '',
        whatsapp: socials.whatsapp ?? '',
        facebook: socials.facebook ?? '',
        x: socials.x ?? '',
        tiktok: socials.tiktok ?? ''
      }
    }
  }
}

export const getPublicSiteSettings = async () => {
  const settings = await findOrCreateSettings()
  return toPublicSettings(settings)
}

export const updateSiteTheme = async theme => {
  const settings = await findOrCreateSettings()
  settings.theme = theme
  await settings.save()
  return toPublicSettings(settings)
}

export const updateSiteSeo = async seo => {
  const settings = await findOrCreateSettings()
  settings.seo = seo
  await settings.save()
  return toPublicSettings(settings)
}

export const updateSiteFooter = async footer => {
  const settings = await findOrCreateSettings()
  settings.footer = footer
  await settings.save()
  return toPublicSettings(settings)
}

export const uploadSiteLogo = async file => {
  const settings = await findOrCreateSettings()
  const uploaded = await uploadToCloudinary(file.buffer, 'orla/site-branding')
  const previousPublicId = settings.logoPublicId

  settings.logoUrl = uploaded.url
  settings.logoPublicId = uploaded.publicId
  await settings.save()

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await deleteFromCloudinary(previousPublicId)
  }

  return toPublicSettings(settings)
}
