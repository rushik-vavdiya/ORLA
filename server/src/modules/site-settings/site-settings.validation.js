import { z } from 'zod'

const hexColorSchema = z.string().regex(/^#[0-9a-f]{6}$/i, 'Enter a valid hex color')

const themeColorsSchema = z
  .object({
    ivory: hexColorSchema,
    white: hexColorSchema,
    ink: hexColorSchema,
    stone: hexColorSchema,
    clay: hexColorSchema,
    clayLight: hexColorSchema
  })
  .strict()

const safeSeoUrlSchema = z
  .string()
  .url()
  .refine(value => {
    try {
      const url = new URL(value)
      return (
        !url.username &&
        !url.password &&
        (url.protocol === 'https:' ||
          (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
      )
    } catch {
      return false
    }
  })

const safeSeoUrlOrEmptySchema = z.union([z.literal(''), safeSeoUrlSchema])

const pageSeoSchema = z
  .object({
    title: z.string().trim().max(120),
    description: z.string().trim().max(500),
    keywords: z.string().trim().max(500),
    socialImage: safeSeoUrlOrEmptySchema,
    canonicalPath: z.string().trim().max(2048).regex(/^$|^\/(?!\/)[^?#]*$/),
    noIndex: z.boolean(),
    noFollow: z.boolean()
  })
  .strict()

const seoPagesSchema = z
  .record(
    z.enum([
      'home',
      'about',
      'faq',
      'contact',
      'delivery',
      'sell',
      'shipping',
      'returns',
      'privacy',
      'terms',
      'sizeGuide',
      'collection',
      'product',
      'seller'
    ]),
    pageSeoSchema
  )
  .default({})

const seoSettingsSchema = z
  .object({
    siteUrl: safeSeoUrlOrEmptySchema,
    siteName: z.string().trim().min(1).max(100),
    defaultTitle: z.string().trim().min(1).max(120),
    titleTemplate: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(500),
    keywords: z.string().trim().max(500),
    socialImage: safeSeoUrlOrEmptySchema,
    author: z.string().trim().max(100),
    robotsPolicy: z.enum([
      'index,follow',
      'noindex,follow',
      'index,nofollow',
      'noindex,nofollow'
    ]),
    ogLocale: z.string().trim().regex(/^[a-z]{2}_[A-Z]{2}$/),
    twitterHandle: z.string().trim().max(80),
    twitterCreator: z.string().trim().max(80),
    facebookAppId: z.union([z.literal(''), z.string().regex(/^\d{1,32}$/)]),
    googleSiteVerification: z.string().trim().max(200),
    bingSiteVerification: z.string().trim().max(200),
    yandexSiteVerification: z.string().trim().max(200),
    pinterestSiteVerification: z.string().trim().max(200),
    pages: seoPagesSchema
  })
  .strict()

const footerSettingsSchema = z
  .object({
    supportDescription: z.string().trim().max(240),
    contactEmail: z.union([z.literal(''), z.string().trim().email().max(254)]),
    contactPhone: z
      .string()
      .trim()
      .max(40)
      .refine(
        value => !value || /^\+?\d[\d\s().-]{5,38}$/.test(value),
        'Enter a valid phone number'
      ),
    businessHours: z.string().trim().max(300),
    locationName: z.string().trim().max(120),
    address: z.string().trim().max(500),
    mapUrl: safeSeoUrlOrEmptySchema,
    socials: z
      .object({
        instagram: safeSeoUrlOrEmptySchema,
        youtube: safeSeoUrlOrEmptySchema,
        whatsapp: safeSeoUrlOrEmptySchema,
        facebook: safeSeoUrlOrEmptySchema,
        x: safeSeoUrlOrEmptySchema,
        tiktok: safeSeoUrlOrEmptySchema
      })
      .strict()
  })
  .strict()

export const updateSiteSettingsSchema = z
  .object({
    theme: z
      .object({
        preset: z.enum(['orla', 'sage', 'coastal', 'rose', 'midnight', 'custom']),
        colors: themeColorsSchema
      })
      .strict()
  })
  .strict()

export const updateSiteSeoSchema = z
  .object({
    seo: seoSettingsSchema
  })
  .strict()

export const updateSiteFooterSchema = z
  .object({
    footer: footerSettingsSchema
  })
  .strict()
