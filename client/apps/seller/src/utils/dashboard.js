const DAY = 24 * 60 * 60 * 1000

// The server groups sales by Indian dates, so the chart does too
const dateKey = time => new Date(time).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

// One point for each of the last `count` days, with zero for days without sales.
// skip moves the window back, to get the period before.
export const buildDays = (daily, count, skip = 0) => {
  const byDate = new Map(daily.map(day => [day.date, day]))

  return Array.from({ length: count }, (_, index) => {
    const time = Date.now() - (count - 1 - index + skip) * DAY
    const day = byDate.get(dateKey(time))
    const format = options => new Date(time).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', ...options })

    return {
      label: format({ day: 'numeric', month: 'short' }),
      fullLabel: format({ day: 'numeric', month: 'short', year: 'numeric' }),
      valuePaise: day?.valuePaise || 0,
      orders: day?.orders || 0,
      units: day?.units || 0
    }
  })
}

export const total = (points, field) => points.reduce((sum, point) => sum + point[field], 0)

// Percent change from the period before, or null when there is nothing to compare with
export const change = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null)
