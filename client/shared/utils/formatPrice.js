// Every price on the site is shown through this file. Prices are saved in the
// database as paise (rupees x 100) and shown in the currency the visitor picks.

// Free exchange rates, no key needed
const RATES_URL = 'https://api.frankfurter.dev/v1/latest?base=USD' // every currency the API has
const CACHE_KEY = 'exchange-rates-all'
const CACHE_TIME = 12 * 60 * 60 * 1000

// The most used currencies are listed first, the rest by code
const FIRST = ['INR', 'USD', 'EUR', 'GBP']

const localeFor = currency => (currency === 'INR' ? 'en-IN' : 'en-US')

// "$", "A$", "CHF"...: the same sign the formatted prices use
const symbolFor = currency =>
  new Intl.NumberFormat(localeFor(currency), { style: 'currency', currency })
    .formatToParts(0)
    .find(part => part.type === 'currency').value

// Filled for every currency that has a rate
export const CURRENCY_SYMBOLS = { INR: symbolFor('INR'), USD: symbolFor('USD') }

const nameList = new Intl.DisplayNames(['en'], { type: 'currency' })
export const currencyName = currency => nameList.of(currency)

// How many rupees one unit of each currency is worth. loadRates() updates them
// before the app renders. USD 85 is only used when no rate could ever be loaded.
export const RATES = { INR: 1, USD: 85 }
let hasRates = false
let ratesTick = 0

// Without real rates only rupees can be typed, so no price is saved with a guess
export const availableCurrencies = () => (hasRates ? allCurrencies() : ['INR'])

const allCurrencies = () => [
  ...FIRST.filter(currency => RATES[currency]),
  ...Object.keys(RATES).filter(currency => !FIRST.includes(currency)).sort()
]

// The API answers with "units per US dollar"
const applyRates = rates => {
  const { INR } = rates || {}
  if (!(INR > 0)) return false

  RATES.USD = INR

  for (const [currency, perDollar] of Object.entries(rates)) {
    if (currency === 'INR' || !(perDollar > 0)) continue
    RATES[currency] = INR / perDollar
    CURRENCY_SYMBOLS[currency] = symbolFor(currency)
  }

  hasRates = true
  ratesTick += 1
  return true
}

const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY))
  } catch {
    return null
  }
}

const fetchRates = async () => {
  try {
    const response = await fetch(RATES_URL, { signal: AbortSignal.timeout(2500) })
    const { rates } = await response.json()

    if (rates?.INR > 0) {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ rates, savedAt: Date.now() }))
      return rates
    }
  } catch {
    // Keep the older rate, or the fallback
  }

  return null
}

const notifyRateListeners = () => {
  listeners.forEach(listener => listener())
}

// Use saved rates immediately so the first paint is not blocked on the network.
export const hydrateRates = () => {
  const cached = readCache()
  return applyRates(cached?.rates)
}

// Runs once when the app starts, so the rate stays the same while a page is open.
// Saved rates are applied at once. Fresh rates load in the background and prices
// redraw when they arrive.
export const loadRates = async () => {
  const cached = readCache()

  if (applyRates(cached?.rates)) {
    if (Date.now() - cached.savedAt >= CACHE_TIME) {
      fetchRates().then(rates => {
        if (applyRates(rates)) notifyRateListeners()
      })
    }
    return
  }

  if (applyRates(await fetchRates())) notifyRateListeners()
}

// Saved paise -> the text for a price field in that currency
export const fromPaise = (paise, currency = 'INR') =>
  String(Math.round((paise || 0) / RATES[currency]) / 100)

// Typed price -> paise. When the text still matches the saved price, that exact
// price is kept, so opening and saving a form never changes it by rounding.
export const toPaise = (amount, currency = 'INR', savedPaise) =>
  savedPaise != null && amount === fromPaise(savedPaise, currency)
    ? savedPaise
    : Math.round(Number(amount || 0) * RATES[currency] * 100)

// Rewrites a typed price when the seller switches currency
export const convertAmount = (amount, from, to, savedPaise) =>
  amount === '' ? '' : fromPaise(toPaise(amount, from, savedPaise), to)

// ---------- The currency prices are shown in ----------

const CHOICE_KEY = 'currency'

export const getCurrency = () => {
  const saved = globalThis.localStorage?.getItem(CHOICE_KEY)
  return saved && RATES[saved] ? saved : 'USD'
}

// Snapshot for React: currency plus a rates tick so prices redraw after loadRates
export const getCurrencySnapshot = () => `${getCurrency()}|${ratesTick}`

const listeners = new Set()

// Tells the app to draw its prices again, without reloading the page
export const setCurrency = currency => {
  localStorage.setItem(CHOICE_KEY, currency)
  listeners.forEach(listener => listener())
}

export const subscribeCurrency = listener => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Choices for the switcher
export const displayCurrencies = () => (hasRates ? allCurrencies() : ['INR', 'USD'])

// ---------- Showing prices ----------

// "1 USD = ₹92.00", or the other way round when one unit is worth less than ₹1
export const rateText = currency =>
  RATES[currency] >= 1
    ? `1 ${currency} = ${formatPrice(RATES[currency], 'INR')}`
    : `₹1 = ${(1 / RATES[currency]).toFixed(2)} ${currency}`

const formatter = (currency, options) =>
  new Intl.NumberFormat(localeFor(currency), { style: 'currency', currency, ...options })

// Takes an amount in rupees
export const formatPrice = (rupees, currency = getCurrency()) => {
  if (rupees == null || rupees === '') return ''

  const amount = Number(rupees)
  return Number.isFinite(amount) ? formatter(currency).format(amount / RATES[currency]) : ''
}

// The same for the paise the API sends
export const formatPaise = (paise, currency) => formatPrice((paise || 0) / 100, currency)

// Short price for chart axes, for example $1.2K
export const formatCompactPrice = rupees => {
  const currency = getCurrency()
  return formatter(currency, { notation: 'compact', maximumFractionDigits: 1 })
    .format(Number(rupees || 0) / RATES[currency])
}
