// Suggested values when the option name looks like Size or Color

export const SIZE_GROUPS = [
  {
    label: 'Letter sizes',
    values: ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', 'One Size']
  },
  {
    label: 'Waist / numeric',
    values: ['26', '28', '30', '32', '34', '36', '38', '40', '42', '44']
  },
  {
    label: 'Shoe sizes (EU)',
    values: ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46']
  }
]

export const SIZE_PRESETS = [...new Set(SIZE_GROUPS.flatMap(group => group.values))]

// Every name here has a swatch in @shared/utils/colorSwatch.js, so shoppers see the same color
export const COLOR_PRESETS = [
  'Black',
  'Charcoal',
  'Grey',
  'Silver',
  'White',
  'Ivory',
  'Cream',
  'Beige',
  'Sand',
  'Tan',
  'Camel',
  'Brown',
  'Chocolate',
  'Rust',
  'Terracotta',
  'Red',
  'Maroon',
  'Burgundy',
  'Pink',
  'Rose',
  'Blush',
  'Coral',
  'Orange',
  'Mustard',
  'Yellow',
  'Gold',
  'Olive',
  'Sage',
  'Mint',
  'Green',
  'Emerald',
  'Teal',
  'Sky',
  'Blue',
  'Navy',
  'Lavender',
  'Purple',
  'Plum',
  'Multicolor'
]

const SIZE_NAMES = /^(size|sizes|sz)$/i
const COLOR_NAMES = /^(color|colour|colors|colours)$/i

// 'color' | 'size' | 'custom', from what the seller called the option
export const optionKind = name => {
  const label = String(name || '').trim()

  if (SIZE_NAMES.test(label)) return 'size'
  if (COLOR_NAMES.test(label)) return 'color'

  return 'custom'
}

export const presetsForOption = name => {
  const kind = optionKind(name)

  if (kind === 'size') return SIZE_PRESETS
  if (kind === 'color') return COLOR_PRESETS

  return []
}
