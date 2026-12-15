import { INR_PER_USD, formatCompactUsdPrice, formatUsdPrice } from '@shared/utils/formatPrice.js'

// Shared number formats for the dashboard. They live at module level so
// components that receive them as props do not re-render for nothing.

export const formatNumber = value => Math.round(value ?? 0).toLocaleString('en-IN')

// Prices from the API are in paise
export const formatUsd = paise => formatUsdPrice((paise ?? 0) / 100)

export const formatAxisUsd = paise => formatCompactUsdPrice((paise ?? 0) / 100)

export const formatAxisCount = value => String(Math.round(value))

export const formatOrders = value => `${formatNumber(value)} ${value === 1 ? 'order' : 'orders'}`

export const formatUsers = value => `${formatNumber(value)} ${value === 1 ? 'user' : 'users'}`

export const formatApplications = value =>
  `${formatNumber(value)} ${value === 1 ? 'application' : 'applications'}`

// Paise per US dollar, so chart axes can round to whole dollars
export const PAISE_PER_USD = INR_PER_USD * 100
