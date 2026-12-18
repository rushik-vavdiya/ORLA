import { normalizeSeoSettings } from './siteSeo.js'

export const SITE_THEME_PRESETS = [
  {
    id: 'orla',
    label: 'Orla original',
    colors: {
      ivory: '#F6F2EB',
      white: '#FFFFFF',
      ink: '#171614',
      stone: '#DDD4C7',
      clay: '#9A4E32',
      clayLight: '#D49370'
    }
  },
  {
    id: 'sage',
    label: 'Sage garden',
    colors: {
      ivory: '#F2F4EC',
      white: '#FCFDF9',
      ink: '#202A22',
      stone: '#D5DDCE',
      clay: '#496B54',
      clayLight: '#A9C79C'
    }
  },
  {
    id: 'coastal',
    label: 'Coastal blue',
    colors: {
      ivory: '#F1F6F8',
      white: '#FFFFFF',
      ink: '#1B2838',
      stone: '#D2E2E9',
      clay: '#316C82',
      clayLight: '#91BFCC'
    }
  },
  {
    id: 'rose',
    label: 'Rose atelier',
    colors: {
      ivory: '#FAF2F1',
      white: '#FFFAF9',
      ink: '#322126',
      stone: '#E9D7D5',
      clay: '#994858',
      clayLight: '#D28D98'
    }
  },
  {
    id: 'midnight',
    label: 'Midnight blue',
    colors: {
      ivory: '#F0F1F5',
      white: '#FFFFFF',
      ink: '#1D2230',
      stone: '#D4D8E4',
      clay: '#56658F',
      clayLight: '#9BA7D0'
    }
  }
]

const DEFAULT_THEME = SITE_THEME_PRESETS[0]
export const SITE_SETTINGS_CACHE_KEY = 'orla.storefront.settings'
const COLOR_KEYS = ['ivory', 'white', 'ink', 'stone', 'clay', 'clayLight']
const HEX_COLOR = /^#[0-9a-f]{6}$/i
const DEFAULT_FOOTER = {
  supportDescription: 'Help with orders, returns and sizing from every store.',
  businessHours: 'Mon - Fri 09:00 - 18:00\nSat 10:00 - 16:00'
}

const safeLogoUrl = value => {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const base = typeof window === 'undefined' ? 'https://orla.invalid' : window.location.origin
    const url = new URL(value, base)
    if (url.protocol === 'https:' || url.origin === base) return value
  } catch {
    return ''
  }

  return ''
}

const safeFooterUrl = value => {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const base = typeof window === 'undefined' ? 'https://orla.invalid' : window.location.origin
    const url = new URL(value, base)
    if (url.protocol === 'https:' || url.origin === base) return value
  } catch {
    return ''
  }

  return ''
}

const normalizeFooterSettings = value => {
  const socials = value?.socials || {}

  return {
    supportDescription:
      typeof value?.supportDescription === 'string'
        ? value.supportDescription
        : DEFAULT_FOOTER.supportDescription,
    contactEmail:
      typeof value?.contactEmail === 'string' &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.contactEmail)
        ? value.contactEmail
        : '',
    contactPhone: typeof value?.contactPhone === 'string' ? value.contactPhone : '',
    businessHours:
      typeof value?.businessHours === 'string'
        ? value.businessHours
        : DEFAULT_FOOTER.businessHours,
    locationName: typeof value?.locationName === 'string' ? value.locationName : '',
    address: typeof value?.address === 'string' ? value.address : '',
    mapUrl: safeFooterUrl(value?.mapUrl),
    socials: {
      instagram: safeFooterUrl(socials.instagram),
      youtube: safeFooterUrl(socials.youtube),
      whatsapp: safeFooterUrl(socials.whatsapp),
      facebook: safeFooterUrl(socials.facebook),
      x: safeFooterUrl(socials.x),
      tiktok: safeFooterUrl(socials.tiktok)
    }
  }
}

export const normalizeSiteSettings = value => {
  const colors = value?.theme?.colors || {}
  const presetValue = value?.theme?.preset || DEFAULT_THEME.id
  const preset = SITE_THEME_PRESETS.some(theme => theme.id === presetValue)
    ? presetValue
    : 'custom'

  return {
    logoUrl: safeLogoUrl(value?.logoUrl),
    seo: normalizeSeoSettings(value?.seo),
    footer: normalizeFooterSettings(value?.footer),
    theme: {
      preset,
      colors: Object.fromEntries(
        COLOR_KEYS.map(key => [
          key,
          HEX_COLOR.test(colors[key] || '') ? colors[key] : DEFAULT_THEME.colors[key]
        ])
      )
    }
  }
}

export const readCachedSiteSettings = () => {
  try {
    const cached = localStorage.getItem(SITE_SETTINGS_CACHE_KEY)
    return cached ? normalizeSiteSettings(JSON.parse(cached)) : normalizeSiteSettings()
  } catch {
    return normalizeSiteSettings()
  }
}

export const cacheSiteSettings = value => {
  const settings = normalizeSiteSettings(value)

  try {
    localStorage.setItem(SITE_SETTINGS_CACHE_KEY, JSON.stringify(settings))
  } catch (error) {
    console.warn('Could not cache storefront branding settings', error)
  }

  return settings
}

const hexToRgb = value => {
  const hex = value.slice(1)
  return [0, 2, 4].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16)).join(', ')
}

export const applySiteTheme = settings => {
  const root = document.documentElement
  const normalized = normalizeSiteSettings(settings)
  const colors = normalized.theme.colors

  for (const key of COLOR_KEYS) {
    const cssName = key === 'clayLight' ? '--clay-light' : `--${key}`
    root.style.setProperty(cssName, colors[key])
  }

  root.style.setProperty('--ink-rgb', hexToRgb(colors.ink))
  root.style.setProperty('--ivory-rgb', hexToRgb(colors.ivory))
  root.style.setProperty('--white-rgb', hexToRgb(colors.white))
  root.style.setProperty('--clay-rgb', hexToRgb(colors.clay))

  if (normalized.logoUrl) {
    const favicon = document.querySelector('link[rel="icon"]')
    if (favicon) favicon.href = normalized.logoUrl
  }
}
