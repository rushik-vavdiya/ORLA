// Shared by the orders list and the order detail page
export const formatPrice = paise => `₹${(paise / 100).toLocaleString('en-IN')}`

export const STATUS_STYLES = {
  pending: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Pending' },
  confirmed: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Confirmed' },
  processing: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Processing' },
  shipped: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Shipped' },
  out_for_delivery: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Out for delivery' },
  delivered: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Delivered' },
  cancelled: { pill: 'bg-bad/10 text-bad', dot: 'bg-bad', label: 'Cancelled' },
  returned: { pill: 'bg-stone text-ink-soft', dot: 'bg-ink-soft', label: 'Returned' }
}

// Steps shown in the tracker, in order
export const TRACK_STEPS = [
  ['pending', 'Order placed'],
  ['confirmed', 'Confirmed'],
  ['processing', 'Processing'],
  ['shipped', 'Shipped'],
  ['out_for_delivery', 'Out for delivery'],
  ['delivered', 'Delivered']
]

// A customer can cancel until the order has shipped
export const CANCELLABLE = ['pending', 'confirmed', 'processing']

// Filter tabs on the list page; `null` means all orders
export const FILTERS = [
  ['all', 'All', null],
  ['active', 'In progress', ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery']],
  ['delivered', 'Delivered', ['delivered']],
  ['closed', 'Cancelled / returned', ['cancelled', 'returned']]
]
