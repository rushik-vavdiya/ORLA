import { useSyncExternalStore } from 'react'
import { getCurrency, getCurrencySnapshot, subscribeCurrency } from './formatPrice.js'

// The chosen currency code. The component is drawn again when it changes,
// and again when live exchange rates arrive.
export default function useCurrency() {
  useSyncExternalStore(subscribeCurrency, getCurrencySnapshot)
  return getCurrency()
}
