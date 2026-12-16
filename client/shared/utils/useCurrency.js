import { useSyncExternalStore } from 'react'
import { getCurrency, subscribeCurrency } from './formatPrice.js'

// The chosen currency. The component is drawn again when it changes.
export default function useCurrency() {
  return useSyncExternalStore(subscribeCurrency, getCurrency)
}
