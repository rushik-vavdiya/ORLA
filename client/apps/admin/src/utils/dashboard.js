// Date helpers for the admin dashboard filters and graphs.
// Dates are plain 'YYYY-MM-DD' strings, the same format the dashboard API uses.

const DAY = 24 * 60 * 60 * 1000

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const pad = number => String(number).padStart(2, '0')
const parseKey = key => new Date(`${key}T00:00:00.000Z`)
const toKey = date => date.toISOString().slice(0, 10)

export const formatDay = key =>
  parseKey(key).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  })

const dayRangeLabel = (startDate, endDate) => `${formatDay(startDate)} – ${formatDay(endDate)}`

const shiftDays = (key, days) => toKey(new Date(parseKey(key).getTime() + days * DAY))

const monthBounds = (year, month) => {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()

  return {
    startDate: `${year}-${pad(month)}-01`,
    endDate: `${year}-${pad(month)}-${pad(lastDay)}`,
    label: `${MONTH_NAMES[month - 1]} ${year}`
  }
}

// The period of the same length right before this one (used to compare)
const previousOf = (startDate, endDate) => {
  const length = Math.round((parseKey(endDate) - parseKey(startDate)) / DAY) + 1
  const previousEnd = shiftDays(startDate, -1)
  const previousStart = shiftDays(previousEnd, -(length - 1))

  return { startDate: previousStart, endDate: previousEnd, label: dayRangeLabel(previousStart, previousEnd) }
}

// Turns the filter choices into { startDate, endDate, label, previous }.
// previous is the period to compare with: { startDate, endDate, label }.
export const buildRange = ({ mode, year, month, startDate, endDate }) => {
  if (mode === 'month') {
    const previousMonth = month === 1 ? monthBounds(year - 1, 12) : monthBounds(year, month - 1)

    return { ...monthBounds(year, month), previous: previousMonth }
  }

  if (mode === 'year') {
    const previousYear = year - 1

    return {
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`,
      label: String(year),
      previous: { startDate: `${previousYear}-01-01`, endDate: `${previousYear}-12-31`, label: String(previousYear) }
    }
  }

  if (mode === 'custom') {
    return { startDate, endDate, label: dayRangeLabel(startDate, endDate), previous: previousOf(startDate, endDate) }
  }

  // Last 30 days
  const today = new Date()
  const start = new Date(today)
  start.setDate(start.getDate() - 29)
  const localKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  const range = { startDate: localKey(start), endDate: localKey(today) }

  return { ...range, label: 'Last 30 days', previous: previousOf(range.startDate, range.endDate) }
}

// The last few years for the year dropdown
export const getYearOptions = () => {
  const thisYear = new Date().getFullYear()
  return Array.from({ length: 6 }, (_, index) => thisYear - index)
}

// Puts orders, new users and seller applications into one list of days.
// Each row: { date, orders, value, users, applications }
export const mergeDailyRows = ({ orders = [], users = [], sellers = [] }) => {
  const days = new Map()

  const rowFor = date => {
    if (!days.has(date)) days.set(date, { date, orders: 0, value: 0, users: 0, applications: 0 })
    return days.get(date)
  }

  for (const row of orders) {
    const day = rowFor(row.date)
    day.orders += row.orderCount
    day.value += row.orderValuePaise
  }
  for (const user of users) rowFor(user.createdAt.slice(0, 10)).users += 1
  for (const seller of sellers) rowFor(seller.createdAt.slice(0, 10)).applications += 1

  return [...days.values()]
}

// One point per day for short ranges, one point per month for long ranges.
// Days and months without data are filled with 0 so the graph has no gaps.
// fields: the numbers to keep on each point, for example ['orders', 'value'].
export const buildSeries = ({ startDate, endDate }, daily, fields) => {
  const zeros = () => Object.fromEntries(fields.map(field => [field, 0]))

  const start = parseKey(startDate)
  const end = parseKey(endDate)
  const days = Math.round((end - start) / DAY) + 1

  if (days <= 92) {
    const byDay = new Map(daily.map(row => [row.date, row]))

    return Array.from({ length: days }, (_, index) => {
      const key = toKey(new Date(start.getTime() + index * DAY))
      const row = byDay.get(key)

      return {
        label: String(Number(key.slice(8))),
        fullLabel: formatDay(key),
        ...Object.fromEntries(fields.map(field => [field, row?.[field] ?? 0]))
      }
    })
  }

  const months = new Map()
  let cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1))

  while (cursor <= end) {
    months.set(toKey(cursor).slice(0, 7), {
      month: cursor.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      year: cursor.getUTCFullYear(),
      fullLabel: cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
      ...zeros()
    })
    cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1))
  }

  for (const row of daily) {
    const month = months.get(row.date.slice(0, 7))

    if (month) {
      for (const field of fields) month[field] += row[field] ?? 0
    }
  }

  // Add the year to the label only when the range is longer than a year
  const showYear = months.size > 12

  return [...months.values()].map(({ month, year, ...rest }) => ({
    ...rest,
    label: showYear ? `${month} ${String(year).slice(2)}` : month
  }))
}
