import { RATES, formatCompactPrice, formatPaise, getCurrency } from '@shared/utils/formatPrice.js'

// Shared number formats for the dashboard. They live at module level so
// components that receive them as props do not re-render for nothing.

export const formatNumber = value => Math.round(value ?? 0).toLocaleString('en-IN')

// Prices from the API are in paise
export const formatMoney = paise => formatPaise(paise)

export const formatAxisMoney = paise => formatCompactPrice((paise ?? 0) / 100)

export const formatAxisCount = value => String(Math.round(value))

export const formatOrders = value => `${formatNumber(value)} ${value === 1 ? 'order' : 'orders'}`

export const formatUsers = value => `${formatNumber(value)} ${value === 1 ? 'user' : 'users'}`

export const formatApplications = value =>
  `${formatNumber(value)} ${value === 1 ? 'application' : 'applications'}`

// Paise in one unit of the chosen currency, so chart axes can round to whole
// numbers. A function, because the exchange rate loads after this file does.
export const paisePerUnit = () => RATES[getCurrency()] * 100
