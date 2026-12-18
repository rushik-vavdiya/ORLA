export const generateSlug = value =>
  String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const joinSlugPath = slugs =>
  (Array.isArray(slugs) ? slugs : [])
    .map(slug => String(slug || '').trim())
    .filter(Boolean)
    .join('/')

export const splitSlugPath = path =>
  String(path || '')
    .split('/')
    .map(part => part.trim())
    .filter(Boolean)

export const lastSlugFromPath = path => {
  const parts = splitSlugPath(path)
  return parts[parts.length - 1] || ''
}

export const withSlugSuffix = (baseSlug, attempt = 0) => {
  const slug = generateSlug(baseSlug)

  if (!slug) {
    return ''
  }

  if (!attempt || attempt < 1) {
    return slug
  }

  return `${slug}-${attempt}`
}

export const ensureUniqueSlug = async ({
  base,
  exists,
  maxAttempts = 50
}) => {
  const root = generateSlug(base)

  if (!root) {
    return ''
  }

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = withSlugSuffix(root, attempt)

    if (!(await exists(candidate))) {
      return candidate
    }
  }

  return withSlugSuffix(root, Date.now())
}
