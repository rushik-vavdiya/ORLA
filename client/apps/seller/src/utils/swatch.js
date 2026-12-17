import { getSwatchColor } from '@shared/utils/colorSwatch.js'

const MULTI = 'conic-gradient(from 90deg, #a3312a, #d8b94a, #3c5a3c, #2c4a7c, #5c4a6e, #a3312a)'

// The CSS background shoppers will see for a color name, or null when we have none
export const swatchFill = name => {
  if (/^(multi|multicolou?r|multi-colou?r|mixed|assorted|print)$/i.test(String(name || '').trim())) {
    return MULTI
  }

  return getSwatchColor(name)
}
