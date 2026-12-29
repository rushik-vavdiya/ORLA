/**
 * SVG flag URL from Express `/flags` (flag-icons 4x3).
 * Kept apart from country/state data so flags never pull that large dataset.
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
