import { SIZE_PRESETS } from './optionPresets.js'

// [['S', 'M'], ['Red', 'Blue']] -> [['S', 'Red'], ['S', 'Blue'], ['M', 'Red'], ['M', 'Blue']]
export const makeCombinations = valueLists =>
  valueLists.reduce(
    (combinations, values) =>
      combinations.flatMap(combination => values.map(value => [...combination, value])),
    [[]]
  )

// "S, M, L" -> ['S', 'M', 'L'] (no empty or repeated values)
export const splitValues = text => [
  ...new Set(text.split(',').map(value => value.trim()).filter(Boolean))
]

// Variant name from its option values: ['Red', 'M'] -> "Red / M"
export const makeVariantName = values => values.join(' / ')

// SKU from the product's SKU (or link) and the option values: SHIRT-RED-M
export const makeSku = (base, values) =>
  [base, ...values]
    .map(part => part.toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 12))
    .filter(Boolean)
    .join('-')
    .slice(0, 64)

// Photos every one of these variants has: the ones added for the whole color
export const sharedImages = variants => {
  if (variants.length === 0) return []
  return (variants[0].images || []).filter(image =>
    variants.every(variant => (variant.images || []).some(item => item.publicId === image.publicId))
  )
}

// Stock at or below this is "low" (the server uses the same number)
export const LOW_STOCK = 5

// "Chalk / 10" -> { color: 'Chalk', size: '10' }. One part only is a size, like the shop reads it.
export const splitName = name => {
  const [first, ...rest] = String(name || '').split('/').map(part => part.trim())
  return rest.length ? { color: first, size: rest.join(' / ') } : { color: '', size: first }
}

// XS < S < M ..., 6 < 8 < 10 ..., anything else A-Z after them
const sizeRank = size => {
  const preset = SIZE_PRESETS.findIndex(value => value.toLowerCase() === size.toLowerCase())
  if (preset !== -1 && !/^\d/.test(size)) return [0, preset, '']
  const number = parseFloat(size)
  if (!Number.isNaN(number)) return [1, number, '']
  return [2, 0, size.toLowerCase()]
}

export const compareSizes = (a, b) => {
  const [ga, na, ta] = sizeRank(a)
  const [gb, nb, tb] = sizeRank(b)
  return ga - gb || na - nb || ta.localeCompare(tb)
}

// Colors keep the order they were added in; sizes inside a color go small to large
export const groupByColor = variants => {
  const groups = new Map()

  for (const variant of variants) {
    const { color, size } = splitName(variant.variantName)
    const key = color.toLowerCase()
    if (!groups.has(key)) groups.set(key, { key, color, items: [] })
    groups.get(key).items.push({ variant, size })
  }

  return [...groups.values()].map(group => ({
    ...group,
    items: group.items.sort((a, b) => compareSizes(a.size, b.size))
  }))
}

export const stockState = stock => {
  if (stock <= 0) return { label: 'Out of stock', dot: 'bg-bad', text: 'text-bad', chip: 'border-bad/25 bg-bad/5 text-bad' }
  if (stock <= LOW_STOCK) return { label: 'Low stock', dot: 'bg-warn', text: 'text-warn', chip: 'border-warn/30 bg-warn/5 text-warn' }
  return { label: 'In stock', dot: 'bg-ok', text: 'text-ok', chip: '' }
}
