const INDIA_PIN_API = 'https://aniket-thapa.github.io/india-pincode-api'

const areaCache = new Map()
const districtCache = new Map()

const slugify = value =>
  String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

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

const fetchJson = async url => {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' }
  })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`Upstream ${response.status}: ${text.slice(0, 120)}`)
  }
  return response.json()
}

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
      return { district, score }
    })
    .filter(item => item.score >= 60)
    .sort((a, b) => b.score - a.score)

  if (!scored.length) return []
  const top = scored[0].score
  return scored
    .filter(item => item.score >= Math.min(top, 80) || item.score >= 90)
    .map(item => item.district)
}

const loadStateDistricts = async stateName => {
  const stateSlug = slugify(stateName)
  if (!stateSlug) return []
  if (districtCache.has(stateSlug)) return districtCache.get(stateSlug)
  const payload = await fetchJson(`${INDIA_PIN_API}/states/${stateSlug}.json`)
  const districts = Array.isArray(payload?.districts) ? payload.districts : []
  districtCache.set(stateSlug, districts)
  return districts
}

/**
 * All main localities / post offices for an Indian city (with PIN).
 */
export const listCityAreas = async ({ city = '', state = '', country = 'India' }) => {
  const cityName = String(city || '').trim()
  const stateName = String(state || '').trim()
  if (!cityName || !stateName) return []

  const cacheKey = `${country}|${stateName}|${cityName}`.toLowerCase()
  const cached = areaCache.get(cacheKey)
  if (cached && Date.now() - cached.at < 60 * 60 * 1000) return cached.list

  if (country && !/^(india|in)$/i.test(String(country).trim())) {
    return []
  }

  const districts = await loadStateDistricts(stateName)
  const matched = matchCityDistricts(cityName, districts)
  if (!matched.length) {
    areaCache.set(cacheKey, { at: Date.now(), list: [] })
    return []
  }

  const stateSlug = slugify(stateName)
  const payloads = await Promise.all(
    matched.map(district =>
      fetchJson(
        `${INDIA_PIN_API}/districts/${stateSlug}/${district.slug}.json`
      ).catch(() => null)
    )
  )

  const seen = new Set()
  const list = []
  const offices = payloads.flatMap(payload =>
    Array.isArray(payload?.offices) ? payload.offices : []
  )

  const ranked = [...offices].sort((a, b) => {
    const rank = type => {
      const value = String(type || '').toUpperCase()
      if (value === 'HO' || value === 'GPO') return 0
      if (value === 'SO' || value === 'PO') return 1
      return 2
    }
    return rank(a.officeType) - rank(b.officeType)
  })

  for (const office of ranked) {
    const name = cleanAreaName(office.officeName)
    if (!name || name.length < 2) continue
    const postalCode = String(office.pincode || '').trim()
    const key = `${name.toLowerCase()}|${postalCode}`
    if (seen.has(key)) continue
    seen.add(key)
    list.push({
      id: `in-${postalCode}-${slugify(name)}`,
      name,
      label: postalCode ? `${name} · PIN ${postalCode}` : name,
      city: titleCaseWords(office.districtName || office.district || cityName),
      state: titleCaseWords(office.stateName || office.state || stateName),
      country: 'India',
      postalCode,
      officeType: office.officeType || ''
    })
  }

  list.sort((a, b) => a.name.localeCompare(b.name))
  areaCache.set(cacheKey, { at: Date.now(), list })
  return list
}
