import { RATES, getCurrency } from '@shared/utils/formatPrice.js'

const quote = value => `"${String(value).replaceAll('"', '""')}"`

// Saves the graph numbers as a CSV file the admin can open in Excel
export const downloadDashboardCsv = (points, label) => {
  const header = ['Period', 'Orders', `Order value (${getCurrency()})`, 'New users', 'Seller applications']
  const rows = points.map(point => [
    point.fullLabel,
    point.orders,
    (point.value / 100 / RATES[getCurrency()]).toFixed(2),
    point.users,
    point.applications
  ])

  const text = [header, ...rows].map(row => row.map(quote).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')

  link.href = url
  link.download = `orla-dashboard-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
