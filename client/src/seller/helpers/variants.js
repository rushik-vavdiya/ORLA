// Prices are typed in rupees and stored in paise
export const toPaise = rupees => Math.round(Number(rupees || 0) * 100)
export const toRupees = paise => String((paise || 0) / 100)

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
