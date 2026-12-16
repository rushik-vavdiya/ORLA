export const STATUS_STYLES = {
  open: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Open — accept first' },
  assigned: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Accepted' },
  accepted: { pill: 'bg-warn/10 text-warn', dot: 'bg-warn', label: 'Accepted' },
  picked_up: { pill: 'bg-clay/10 text-clay', dot: 'bg-clay', label: 'Picked up' },
  out_for_delivery: { pill: 'bg-ink/10 text-ink', dot: 'bg-ink', label: 'Out for delivery' },
  delivered: { pill: 'bg-ok/10 text-ok', dot: 'bg-ok', label: 'Delivered' },
  cancelled: { pill: 'bg-bad/10 text-bad', dot: 'bg-bad', label: 'Cancelled' },
  failed: { pill: 'bg-bad/10 text-bad', dot: 'bg-bad', label: 'Failed' }
}

export const ACTIVE_STATUSES = ['assigned', 'accepted', 'out_for_delivery']
export const DONE_STATUSES = ['delivered', 'cancelled', 'failed']

export const NEXT_ACTION = {
  assigned: { label: 'Start out for delivery', next: 'out_for_delivery' },
  accepted: { label: 'Start out for delivery', next: 'out_for_delivery' },
  out_for_delivery: { label: 'Mark delivered', next: 'delivered' }
}
