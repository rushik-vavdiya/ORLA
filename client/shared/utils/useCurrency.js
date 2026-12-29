import { useSyncExternalStore } from 'react'
import { getCurrencySnapshot, subscribeCurrency } from './formatPrice.js'

// The chosen currency. The component is drawn again when it changes,
// and again when live exchange rates arrive.
export default function useCurrency() {
  return useSyncExternalStore(subscribeCurrency, getCurrencySnapshot)
}
