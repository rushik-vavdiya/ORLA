// Suggested values when the option name looks like Size or Color
export const SIZE_PRESETS = [
  'XXS',
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  '3XL',
  '4XL',
  'One Size',
  '28',
  '30',
  '32',
  '34',
  '36',
  '38',
  '40',
  '42'
]

export const COLOR_PRESETS = [
  'Black',
  'White',
  'Ivory',
  'Grey',
  'Charcoal',
  'Navy',
  'Blue',
  'Light Blue',
  'Red',
  'Maroon',
  'Pink',
  'Rose',
  'Orange',
  'Yellow',
  'Green',
  'Olive',
  'Beige',
  'Brown',
  'Tan',
  'Gold',
  'Silver',
  'Purple',
  'Multicolor'
]

const SIZE_NAMES = /^(size|sizes|sz)$/i
const COLOR_NAMES = /^(color|colour|colors|colours)$/i

export const presetsForOption = name => {
  const label = String(name || '').trim()

  if (SIZE_NAMES.test(label)) return SIZE_PRESETS
  if (COLOR_NAMES.test(label)) return COLOR_PRESETS

  return []
}
