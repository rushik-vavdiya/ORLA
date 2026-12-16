import { ESTIMATED_DELIVERY_DAYS, getEstimatedDeliveryDate } from '@shared/utils/delivery.js'

const STORAGE_KEY = 'orla.delivery.assignments'

const daysFromNow = offset => {
  const date = new Date()
  date.setHours(10, 0, 0, 0)
  date.setDate(date.getDate() + offset)
  return date.toISOString()
}

const seedAssignments = () => [
  {
    id: 'dlv-1001',
    orderNumber: 'MH-1797417404765-DEMO001',
    status: 'assigned',
    assignedAt: daysFromNow(0),
    estimatedDeliveryAt: getEstimatedDeliveryDate().toISOString(),
    packageCount: 1,
    codPaise: 0,
    customer: {
      name: 'Aisha Khan',
      phone: '98765 43210',
      addressLine1: '14 Lakeview Residency',
      addressLine2: 'Near City Mall',
      city: 'Surat',
      state: 'Gujarat',
      postalCode: '395007'
    },
    items: [
      { name: 'Vivia Evening Dress', variant: 'Warm Taupe / 8', quantity: 1 }
    ],
    notes: 'Call before arrival.'
  },
  {
    id: 'dlv-1002',
    orderNumber: 'MH-1797417404765-DEMO002',
    status: 'picked_up',
    assignedAt: daysFromNow(0),
    estimatedDeliveryAt: getEstimatedDeliveryDate().toISOString(),
    packageCount: 2,
    codPaise: 1990000,
    customer: {
      name: 'Rohan Mehta',
      phone: '98123 45678',
      addressLine1: '22 Ring Road Plaza',
      addressLine2: 'Shop 4, Ground floor',
      city: 'Surat',
      state: 'Gujarat',
      postalCode: '395002'
    },
    items: [
      { name: 'Odette Garden Dress', variant: 'Midnight / 14', quantity: 1 },
      { name: 'Linen Scarf', variant: 'Ivory', quantity: 1 }
    ],
    notes: ''
  },
  {
    id: 'dlv-1003',
    orderNumber: 'MH-1797417404765-DEMO003',
    status: 'out_for_delivery',
    assignedAt: daysFromNow(0),
    estimatedDeliveryAt: getEstimatedDeliveryDate().toISOString(),
    packageCount: 1,
    codPaise: 0,
    customer: {
      name: 'Neha Patel',
      phone: '99001 12233',
      addressLine1: '88 Palm Grove Society',
      addressLine2: 'B-402',
      city: 'Surat',
      state: 'Gujarat',
      postalCode: '395009'
    },
    items: [
      { name: 'Coastal Linen Set', variant: 'Sand / M', quantity: 1 }
    ],
    notes: 'Leave with security if not home.'
  },
  {
    id: 'dlv-1004',
    orderNumber: 'MH-1797417404765-DEMO004',
    status: 'delivered',
    assignedAt: daysFromNow(-1),
    estimatedDeliveryAt: getEstimatedDeliveryDate(new Date(Date.now() - 86400000)).toISOString(),
    deliveredAt: daysFromNow(-1),
    packageCount: 1,
    codPaise: 0,
    customer: {
      name: 'Kabir Shah',
      phone: '98220 33445',
      addressLine1: '5 Heritage Lane',
      addressLine2: '',
      city: 'Surat',
      state: 'Gujarat',
      postalCode: '395001'
    },
    items: [
      { name: 'Studio Blazer', variant: 'Charcoal / 40', quantity: 1 }
    ],
    notes: ''
  },
  {
    id: 'dlv-1005',
    orderNumber: 'MH-1797417404765-DEMO005',
    status: 'assigned',
    assignedAt: daysFromNow(0),
    estimatedDeliveryAt: getEstimatedDeliveryDate().toISOString(),
    packageCount: 1,
    codPaise: 890000,
    customer: {
      name: 'Meera Desai',
      phone: '97654 22110',
      addressLine1: '19 Canal Road',
      addressLine2: 'Opposite City Park',
      city: 'Surat',
      state: 'Gujarat',
      postalCode: '395003'
    },
    items: [
      { name: 'Everyday Tee Pack', variant: 'White / L', quantity: 2 }
    ],
    notes: `Deliver within ${ESTIMATED_DELIVERY_DAYS} days of order.`
  }
]

const readStored = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

const writeStored = assignments => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments))
  } catch {
    // Ignore storage failures
  }
}

export const loadAssignments = () => {
  const stored = readStored()
  if (stored?.length) return stored

  const seed = seedAssignments()
  writeStored(seed)
  return seed
}

export const saveAssignments = assignments => {
  writeStored(assignments)
  return assignments
}

export const resetAssignments = () => {
  const seed = seedAssignments()
  writeStored(seed)
  return seed
}
