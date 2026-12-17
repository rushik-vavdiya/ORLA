// Maps a color name (e.g. "Forest Green", "Deep Navy") to a swatch color.
// Falls back to null when unknown, so the UI can show a text chip instead.
const COLOR_MAP = {
  black: '#15120f',
  jet: '#15120f',
  onyx: '#1b1a19',
  ink: '#1c2230',
  white: '#f5f3ef',
  'off white': '#f1ece1',
  'off-white': '#f1ece1',
  ivory: '#f2ede2',
  ecru: '#e8dfcb',
  chalk: '#ece8df',
  parchment: '#e9dcc0',
  rosewood: '#7a3f3c',
  tortoiseshell: '#6b4423',
  cream: '#efe7d8',
  bone: '#e6ddcc',
  pearl: '#ece6da',
  natural: '#e4d8c3',
  oat: '#d9cbb2',
  oatmeal: '#d9cbb2',
  champagne: '#e6d3ad',
  nude: '#d8b9a0',
  sand: '#d8c6a3',
  beige: '#d9c7a7',
  stone: '#aba497',
  taupe: '#9c8f7e',
  khaki: '#b5a77d',
  tan: '#c69a6d',
  camel: '#c19a6b',
  latte: '#b8977a',
  mocha: '#7b5a45',
  cocoa: '#5f4334',
  cognac: '#8a4b2a',
  walnut: '#5c4030',
  brown: '#5b3a29',
  espresso: '#3b2a20',
  chocolate: '#4a2c1d',
  rust: '#9c4a2d',
  terracotta: '#b0583d',
  brick: '#8e3b2e',
  clay: '#a8644a',
  sienna: '#8f4f2f',
  ochre: '#c38b2f',
  saffron: '#d9952b',
  olive: '#6b6b3a',
  moss: '#5d6a3e',
  forest: '#2f4733',
  emerald: '#2f6b4f',
  bottle: '#1f3d2e',
  green: '#3c5a3c',
  sage: '#9caf88',
  mint: '#b7d8c3',
  teal: '#2e6b6b',
  aqua: '#7fc4c4',
  turquoise: '#3fa8a6',
  navy: '#1f2a44',
  midnight: '#1a2033',
  blue: '#2c4a7c',
  cobalt: '#2b4fa0',
  royal: '#2a3f8f',
  indigo: '#36415c',
  denim: '#3f5872',
  steel: '#5f7184',
  slate: '#5a6470',
  powder: '#b9cde0',
  sky: '#9ec8e0',
  grey: '#8a8782',
  gray: '#8a8782',
  heather: '#9b9792',
  ash: '#b3afa8',
  smoke: '#8f8c88',
  silver: '#b9b9b6',
  graphite: '#4a4a4a',
  charcoal: '#3a3a3a',
  red: '#a3312a',
  cherry: '#8e1f2a',
  wine: '#5a1d2a',
  maroon: '#5c2027',
  burgundy: '#5c1f2c',
  berry: '#7a2a4a',
  plum: '#5e3448',
  mauve: '#a07c88',
  rose: '#c98b8f',
  pink: '#dba6ab',
  blush: '#e4c2bf',
  peach: '#efb999',
  coral: '#e07a62',
  fuchsia: '#b23a7a',
  magenta: '#a3366f',
  yellow: '#d8b94a',
  lemon: '#e8d76a',
  mustard: '#c99a2e',
  gold: '#b9975b',
  orange: '#c56a33',
  purple: '#5c4a6e',
  lilac: '#c3add0',
  lavender: '#b7a7c9'
}

// Last resort: a plain CSS color name the browser knows (e.g. "Crimson")
const cssColor = name => {
  const value = name.replace(/\s+/g, '')
  return typeof CSS !== 'undefined' && CSS.supports?.('color', value)
    ? value
    : null
}

export const getSwatchColor = name => {
  const key = name?.trim().toLowerCase()
  if (!key) return null
  if (COLOR_MAP[key]) return COLOR_MAP[key]

  // Hex code typed as the color name
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(key)) return key

  // "Deep Navy", "Dark Olive Check": use the last word we know
  const words = key.split(/[\s/-]+/).reverse()
  for (const word of words) {
    if (COLOR_MAP[word]) return COLOR_MAP[word]
  }

  return cssColor(key)
}

const hexToRgb = hex => {
  let value = String(hex || '').replace('#', '').trim()
  if (value.length === 3) value = value.split('').map(char => char + char).join('')
  if (!/^[0-9a-f]{6}$/i.test(value)) return null

  return [0, 2, 4].map(start => parseInt(value.slice(start, start + 2), 16))
}

// True for pale swatches (white, ivory, mint...) that need a dark tick and a border
export const isLightColor = color => {
  const rgb = hexToRgb(color)
  if (!rgb) return false

  const [r, g, b] = rgb
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.72
}

const titleCase = text => text.replace(/\b\w/g, char => char.toUpperCase())

// "#2f6a4e" -> "Emerald": the closest color we have a name (and swatch) for
export const nearestColorName = hex => {
  const target = hexToRgb(hex)
  if (!target) return ''

  let best = ''
  let bestDistance = Infinity

  for (const [name, value] of Object.entries(COLOR_MAP)) {
    const rgb = hexToRgb(value)
    const distance = rgb.reduce((sum, channel, i) => sum + (channel - target[i]) ** 2, 0)
    if (distance < bestDistance) {
      bestDistance = distance
      best = name
    }
  }

  return titleCase(best)
}
