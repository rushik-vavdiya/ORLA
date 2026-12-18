import { Country, State } from 'country-state-city'

const countries = Country.getAllCountries()
const cityCache = new Map()
const CITY_FETCH_MS = 10000

/** CountriesNow sometimes uses older / split territory names vs CSC. */
const STATE_ALIASES = {
  'dadra and nagar haveli and daman and diu': [
    'Dadra and Nagar Haveli',
    'Daman and Diu'
  ],
  'andaman and nicobar islands': [
    'Andaman and Nicobar Islands',
    'Andaman & Nicobar'
  ]
}

/**
 * SVG flag URL from Express `/flags` (flag-icons 4x3).
 * Uses the API origin when VITE_API_URL is absolute; otherwise same-origin `/flags`.
 */
export const getFlagUrl = isoCode => {
  const code = String(isoCode || '')
    .trim()
    .toLowerCase()
  if (!code || code.length !== 2) return ''

  const apiUrl = import.meta.env.VITE_API_URL || ''
  if (typeof apiUrl === 'string' && /^https?:\/\//i.test(apiUrl)) {
    try {
      return `${new URL(apiUrl).origin}/flags/${code}.svg`
    } catch {
      // fall through
    }
  }

  return `/flags/${code}.svg`
}

/** Sorted once for searchable dial-code / country lists. */
export const getCountries = () => countries

export const getCountryByName = name =>
  countries.find(
    country => country.name.toLowerCase() === String(name || '').trim().toLowerCase()
  ) || null

export const getCountryByCode = code =>
  Country.getCountryByCode(String(code || '').toUpperCase()) || null

/** Offline states — no network, so the picker never stays on “Loading…”. */
export const getStatesOfCountry = countryCode =>
  countryCode ? State.getStatesOfCountry(countryCode) : []

export const findStateByName = (countryCode, stateName) => {
  if (!countryCode || !stateName) return null
  const needle = String(stateName).trim().toLowerCase()
  return (
    getStatesOfCountry(countryCode).find(
      state => state.name.toLowerCase() === needle
    ) || null
  )
}

/** Dial codes unique by phonecode (keep first country for shared codes). */
export const getDialCodes = () => {
  const seen = new Set()
  const list = []

  for (const country of countries) {
    const code = String(country.phonecode || '').replace(/\D/g, '')
    if (!code || seen.has(code)) continue
    seen.add(code)
    list.push({
      isoCode: country.isoCode,
      name: country.name,
      flag: country.flag,
      flagSrc: getFlagUrl(country.isoCode),
      dialCode: `+${code}`
    })
  }

  return list.sort((a, b) => a.name.localeCompare(b.name))
}

const dialCodes = getDialCodes()

const normalizeCityList = list =>
  Array.from(
    new Set(
      (Array.isArray(list) ? list : [])
        .filter(Boolean)
        .map(item => String(item).trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b))

const stateNameCandidates = stateName => {
  const trimmed = String(stateName || '').trim()
  if (!trimmed) return []
  const aliases = STATE_ALIASES[trimmed.toLowerCase()] || []
  return [trimmed, ...aliases.filter(name => name !== trimmed)]
}

const postCities = async (endpoint, body, signal) => {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal
  })

  if (!response.ok) return []

  const payload = await response.json()
  return normalizeCityList(payload?.data)
}

/** Offline cities for a state (lazy-loaded chunk — avoids shipping City in the main bundle). */
export const fetchCitiesOffline = async (countryCode, stateCode) => {
  if (!countryCode || !stateCode) return []
  try {
    const { City } = await import('country-state-city')
    return normalizeCityList(
      City.getCitiesOfState(countryCode, stateCode).map(city => city.name)
    )
  } catch {
    return []
  }
}

/**
 * Free CountriesNow API for cities, with offline CSC fallback.
 * Abort / timeout must not poison the cache with an empty list.
 */
export const fetchCities = async (
  countryName,
  stateName,
  signal,
  { countryCode = '', stateCode = '' } = {}
) => {
  const country = String(countryName || '').trim()
  const state = String(stateName || '').trim()
  if (!country) return []

  const cacheKey = `${country.toLowerCase()}::${state.toLowerCase()}`
  if (cityCache.has(cacheKey)) return cityCache.get(cacheKey)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CITY_FETCH_MS)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)

  const isAbort = err =>
    err?.name === 'AbortError' || signal?.aborted || controller.signal.aborted

  try {
    let list = []

    if (state) {
      for (const candidate of stateNameCandidates(state)) {
        list = await postCities(
          'https://countriesnow.space/api/v0.1/countries/state/cities',
          { country, state: candidate },
          controller.signal
        )
        if (list.length) break
      }
    } else {
      list = await postCities(
        'https://countriesnow.space/api/v0.1/countries/cities',
        { country },
        controller.signal
      )
    }

    if (!list.length && countryCode && stateCode) {
      list = await fetchCitiesOffline(countryCode, stateCode)
    }

    cityCache.set(cacheKey, list)
    return list
  } catch (err) {
    if (isAbort(err)) return []

    // Network failure — try offline, then cache whatever we got
    let list = []
    if (countryCode && stateCode) {
      list = await fetchCitiesOffline(countryCode, stateCode)
    }
    cityCache.set(cacheKey, list)
    return list
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

const areaCityCache = new Map()
const stateDistrictCache = new Map()

const INDIA_PIN_API = 'https://aniket-thapa.github.io/india-pincode-api'

const slugify = value =>
  String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Strip postal suffixes so “Andheri East S.O” / “Bandra(East)” → clean area names. */
const cleanAreaName = name =>
  String(name || '')
    .replace(/\(([^)]*)\)/g, ' $1 ')
    .replace(/\b(G\.?\s*P\.?\s*O\.?|H\.?\s*O\.?|S\.?\s*O\.?|B\.?\s*O\.?|P\.?\s*O\.?)\b\.?/gi, ' ')
    .replace(/\b(dely|delivery)\b/gi, ' ')
    .replace(/\bRS\b/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()

const titleCaseWords = value =>
  String(value || '')
    .toLowerCase()
    .replace(/\b\w/g, char => char.toUpperCase())

const isIndia = country => {
  const value = String(country || '').trim().toLowerCase()
  return !value || value === 'india' || value === 'in'
}

const fetchJson = async (url, signal) => {
  const response = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' }
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

const loadStateDistricts = async (stateName, signal) => {
  const stateSlug = slugify(stateName)
  if (!stateSlug) return []
  if (stateDistrictCache.has(stateSlug)) return stateDistrictCache.get(stateSlug)

  const payload = await fetchJson(
    `${INDIA_PIN_API}/states/${stateSlug}.json`,
    signal
  )
  const districts = Array.isArray(payload?.districts) ? payload.districts : []
  stateDistrictCache.set(stateSlug, districts)
  return districts
}

/** Pick postal districts that belong to this city (incl. Mumbai + Mumbai Suburban). */
const matchCityDistricts = (cityName, districts) => {
  const city = String(cityName || '').trim().toLowerCase()
  const citySlug = slugify(cityName)
  if (!citySlug || !districts.length) return []

  const scored = districts
    .map(district => {
      const name = String(district.name || '').toLowerCase()
      const slug = String(district.slug || '')
      let score = 0

      if (slug === citySlug || name === city) score = 100
      else if (slug.startsWith(`${citySlug}-`) || slug.startsWith(citySlug)) score = 90
      else if (citySlug.startsWith(slug) && slug.length >= 4) score = 80
      else if (name.includes(city) || city.includes(name)) score = 60
      else if (slug.includes(citySlug) || citySlug.includes(slug)) score = 40

      return { district, score }
    })
    .filter(item => item.score >= 60)
    .sort((a, b) => b.score - a.score)

  // Keep strong matches; for “Mumbai” this yields mumbai + mumbai-suburban
  if (!scored.length) return []
  const top = scored[0].score
  return scored
    .filter(item => item.score >= Math.min(top, 80) || item.score >= 90)
    .map(item => item.district)
}

const officesToAreas = (offices, { city, state, country }) => {
  const seen = new Set()
  const list = []

  const ranked = [...(offices || [])].sort((a, b) => {
    const rank = type => {
      const value = String(type || '').toUpperCase()
      if (value === 'HO' || value === 'GPO') return 0
      if (value === 'SO' || value === 'PO') return 1
      return 2
    }
    return rank(a.officeType) - rank(b.officeType)
  })

  for (const office of ranked) {
    const rawName = String(office.officeName || '').trim()
    const name = cleanAreaName(rawName)
    if (!name || name.length < 2) continue

    const postalCode = String(office.pincode || '').trim()
    const key = `${name.toLowerCase()}|${postalCode}`
    if (seen.has(key)) continue
    seen.add(key)

    list.push({
      id: `in-${postalCode}-${slugify(name)}`,
      name,
      label: postalCode ? `${name} · PIN ${postalCode}` : name,
      city: titleCaseWords(office.districtName || office.district || city),
      state: titleCaseWords(office.stateName || office.state || state),
      country: country || 'India',
      postalCode,
      officeType: office.officeType || ''
    })
  }

  return list.sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Load all main areas / localities for a city (via ORLA API → India Post data).
 * Cached per city+state so the dropdown can show the full list.
 */
export const fetchCityAreas = async (
  { city = '', state = '', country = '', signal } = {}
) => {
  const cityName = String(city || '').trim()
  const stateName = String(state || '').trim()
  if (!cityName) return []

  const cacheKey = `${String(country || 'India').toLowerCase()}::${stateName.toLowerCase()}::${cityName.toLowerCase()}`
  if (areaCityCache.has(cacheKey)) return areaCityCache.get(cacheKey)

  if (!stateName || !isIndia(country)) {
    areaCityCache.set(cacheKey, [])
    return []
  }

  try {
    const { getCityAreas } = await import('../api/location.api.js')
    const list = await getCityAreas(
      {
        city: cityName,
        state: stateName,
        country: country || 'India'
      },
      { signal }
    )
    if (signal?.aborted) return []
    const normalized = Array.isArray(list) ? list : []
    areaCityCache.set(cacheKey, normalized)
    return normalized
  } catch (err) {
    if (err?.name === 'AbortError' || err?.code === 'ERR_CANCELED' || signal?.aborted) {
      return []
    }
    // Direct CDN fallback if API is down
    try {
      const districts = await loadStateDistricts(stateName, signal)
      const matched = matchCityDistricts(cityName, districts)
      const stateSlug = slugify(stateName)
      const payloads = await Promise.all(
        matched.map(district =>
          fetchJson(
            `${INDIA_PIN_API}/districts/${stateSlug}/${district.slug}.json`,
            signal
          ).catch(() => null)
        )
      )
      const offices = payloads.flatMap(payload =>
        Array.isArray(payload?.offices) ? payload.offices : []
      )
      const list = officesToAreas(offices, {
        city: cityName,
        state: stateName,
        country: country || 'India'
      })
      areaCityCache.set(cacheKey, list)
      return list
    } catch {
      return []
    }
  }
}

/**
 * Area / locality suggestions for a city (filter the loaded post-office list).
 */
export const fetchAreaSuggestions = async (
  query,
  { city = '', state = '', country = '', signal, areas } = {}
) => {
  const term = String(query || '').trim().toLowerCase()
  const cityAreas =
    areas ||
    (await fetchCityAreas({ city, state, country, signal }))

  if (!term) return cityAreas.slice(0, 120)

  return cityAreas
    .filter(item => {
      const haystack = `${item.name} ${item.postalCode} ${item.label}`.toLowerCase()
      return haystack.includes(term)
    })
    .slice(0, 120)
}

/**
 * Split a stored phone like "+91 9876543210" or "9876543210"
 * into { dialCode, nationalNumber, isoCode }.
 */
export const parsePhoneValue = (phone, fallbackIso = 'IN') => {
  const raw = String(phone || '').trim()
  const digits = raw.replace(/[^\d+]/g, '')
  const fallback = getCountryByCode(fallbackIso)
  const fallbackDial = `+${String(fallback?.phonecode || '91').replace(/\D/g, '')}`

  if (!raw) {
    return {
      dialCode: fallbackDial,
      nationalNumber: '',
      isoCode: fallback?.isoCode || 'IN'
    }
  }

  const sorted = [...dialCodes].sort(
    (a, b) => b.dialCode.length - a.dialCode.length
  )

  for (const entry of sorted) {
    const compact = entry.dialCode
    if (
      digits.startsWith(compact) ||
      digits.startsWith(compact.replace('+', ''))
    ) {
      const withoutPlus = digits.replace(/^\+/, '')
      const codeDigits = compact.replace('+', '')
      const national = withoutPlus.startsWith(codeDigits)
        ? withoutPlus.slice(codeDigits.length)
        : withoutPlus
      return {
        dialCode: compact,
        nationalNumber: national,
        isoCode: entry.isoCode
      }
    }
  }

  return {
    dialCode: fallbackDial,
    nationalNumber: raw.replace(/[^\d]/g, ''),
    isoCode: fallback?.isoCode || 'IN'
  }
}

/** Build the single phone string stored in the API. */
export const formatPhoneValue = (dialCode, nationalNumber) => {
  const national = String(nationalNumber || '').replace(/[^\d]/g, '')
  if (!national) return ''
  const code = String(dialCode || '').startsWith('+')
    ? dialCode
    : `+${String(dialCode || '').replace(/\D/g, '')}`
  return `${code} ${national}`.trim()
}
