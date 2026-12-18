import mongoose from 'mongoose'

const HEX_COLOR = /^#[0-9a-f]{6}$/i

const colorsSchema = new mongoose.Schema(
  {
    ivory: { type: String, default: '#F6F2EB', match: HEX_COLOR },
    white: { type: String, default: '#FFFFFF', match: HEX_COLOR },
    ink: { type: String, default: '#171614', match: HEX_COLOR },
    stone: { type: String, default: '#DDD4C7', match: HEX_COLOR },
    clay: { type: String, default: '#9A4E32', match: HEX_COLOR },
    clayLight: { type: String, default: '#D49370', match: HEX_COLOR }
  },
  { _id: false }
)

const themeSchema = new mongoose.Schema(
  {
    preset: {
      type: String,
      enum: ['orla', 'sage', 'coastal', 'rose', 'midnight', 'custom'],
      default: 'orla'
    },
    colors: { type: colorsSchema, default: () => ({}) }
  },
  { _id: false }
)

const pageSeoSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 120, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    keywords: { type: String, trim: true, maxlength: 500, default: '' },
    socialImage: { type: String, trim: true, maxlength: 2048, default: '' },
    canonicalPath: { type: String, trim: true, maxlength: 2048, default: '' },
    noIndex: { type: Boolean, default: false },
    noFollow: { type: Boolean, default: false }
  },
  { _id: false }
)

const seoSchema = new mongoose.Schema(
  {
    siteUrl: { type: String, trim: true, maxlength: 2048, default: '' },
    siteName: { type: String, trim: true, maxlength: 100, default: 'ORLA' },
    defaultTitle: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Independent fashion marketplace'
    },
    titleTemplate: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '{{title}} | {{siteName}}'
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default:
        'Discover independent fashion labels and considered pieces for women and men at ORLA.'
    },
    keywords: { type: String, trim: true, maxlength: 500, default: '' },
    socialImage: { type: String, trim: true, maxlength: 2048, default: '' },
    author: { type: String, trim: true, maxlength: 100, default: '' },
    robotsPolicy: {
      type: String,
      enum: ['index,follow', 'noindex,follow', 'index,nofollow', 'noindex,nofollow'],
      default: 'index,follow'
    },
    ogLocale: { type: String, trim: true, maxlength: 10, default: 'en_US' },
    twitterHandle: { type: String, trim: true, maxlength: 80, default: '' },
    twitterCreator: { type: String, trim: true, maxlength: 80, default: '' },
    facebookAppId: { type: String, trim: true, maxlength: 32, default: '' },
    googleSiteVerification: { type: String, trim: true, maxlength: 200, default: '' },
    bingSiteVerification: { type: String, trim: true, maxlength: 200, default: '' },
    yandexSiteVerification: { type: String, trim: true, maxlength: 200, default: '' },
    pinterestSiteVerification: { type: String, trim: true, maxlength: 200, default: '' },
    pages: { type: Map, of: pageSeoSchema, default: () => new Map() }
  },
  { _id: false }
)

const socialLinksSchema = new mongoose.Schema(
  {
    instagram: { type: String, trim: true, maxlength: 2048, default: '' },
    youtube: { type: String, trim: true, maxlength: 2048, default: '' },
    whatsapp: { type: String, trim: true, maxlength: 2048, default: '' },
    facebook: { type: String, trim: true, maxlength: 2048, default: '' },
    x: { type: String, trim: true, maxlength: 2048, default: '' },
    tiktok: { type: String, trim: true, maxlength: 2048, default: '' }
  },
  { _id: false }
)

const footerSchema = new mongoose.Schema(
  {
    supportDescription: {
      type: String,
      trim: true,
      maxlength: 240,
      default: 'Help with orders, returns and sizing from every store.'
    },
    contactEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
    contactPhone: { type: String, trim: true, maxlength: 40, default: '' },
    businessHours: {
      type: String,
      trim: true,
      maxlength: 300,
      default: 'Mon - Fri 09:00 - 18:00\nSat 10:00 - 16:00'
    },
    locationName: { type: String, trim: true, maxlength: 120, default: '' },
    address: { type: String, trim: true, maxlength: 500, default: '' },
    mapUrl: { type: String, trim: true, maxlength: 2048, default: '' },
    socials: { type: socialLinksSchema, default: () => ({}) }
  },
  { _id: false }
)

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'storefront', unique: true },
    logoUrl: { type: String, default: '' },
    logoPublicId: { type: String, default: '' },
    theme: { type: themeSchema, default: () => ({}) },
    seo: { type: seoSchema, default: () => ({}) },
    footer: { type: footerSchema, default: () => ({}) }
  },
  { timestamps: true, strict: true }
)

const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema)

export default SiteSettings
