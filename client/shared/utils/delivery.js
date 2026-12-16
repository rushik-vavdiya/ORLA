
import { formatDate } from './format.js'

// Fixed delivery window for now — order date + this many days
export const ESTIMATED_DELIVERY_DAYS = 7

export const getEstimatedDeliveryDate = (fromDate = new Date()) => {
  const date = new Date(fromDate)
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + ESTIMATED_DELIVERY_DAYS)
  return date
}

// Prefer the date saved on the order; otherwise count from placed / today
export const resolveEstimatedDeliveryDate = ({ estimatedDeliveryAt, createdAt } = {}) => {
  if (estimatedDeliveryAt) return new Date(estimatedDeliveryAt)
  if (createdAt) return getEstimatedDeliveryDate(createdAt)
  return getEstimatedDeliveryDate()
}

export const formatEstimatedDelivery = (source) =>
  formatDate(resolveEstimatedDeliveryDate(source))

export const estimatedDeliveryLabel = (source) =>
  `Est. delivery by ${formatEstimatedDelivery(source)}`
