import { useCallback, useEffect, useState } from 'react'
import { getAdminOrderOverview } from '@shared/api/admin.api.js'

// Loads the Orders dashboard for the given filters. The previous data stays on
// screen while a new filter loads, so the page does not flash empty.
export const useAdminOrders = params => {
  const [tick, setTick] = useState(0)
  const [state, setState] = useState({ data: null, error: '', loaded: null })
  const key = JSON.stringify(params)
  const request = `${key}|${tick}`

  useEffect(() => {
    let cancelled = false

    getAdminOrderOverview(JSON.parse(key))
      .then(response => {
        if (!cancelled) setState({ data: response.data.data, error: '', loaded: request })
      })
      .catch(error => {
        if (!cancelled) {
          setState(current => ({
            ...current,
            error: error.response?.data?.message || 'Could not load orders',
            loaded: request
          }))
        }
      })

    return () => {
      cancelled = true
    }
  }, [key, request])

  const refresh = useCallback(() => setTick(value => value + 1), [])

  return { data: state.data, error: state.error, loading: state.loaded !== request, refresh }
}
