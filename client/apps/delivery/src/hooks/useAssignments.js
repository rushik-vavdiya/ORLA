import { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useLive } from '@shared/hooks/useLive.js'
import {
  acceptAssignment,
  getAvailableAssignments,
  getMyAssignments
} from '@shared/api/delivery.api.js'
import {
  completeDeliveryOrder,
  startDeliveryOrder
} from '@shared/api/orders.api.js'

const mergeUnique = (...lists) => {
  const map = new Map()
  for (const list of lists) {
    for (const item of list || []) {
      map.set(item.id, item)
    }
  }
  return [...map.values()]
}

// The last jobs that were loaded. Another screen shows them at once
// while it asks the server for new ones.
let saved = null

export const useAssignments = () => {
  const userId = useSelector(state => state.auth.user?.id || state.auth.user?._id)
  const start = saved && saved.userId === userId ? saved : null
  const [assignments, setAssignments] = useState(start?.assignments || [])
  const [available, setAvailable] = useState(start?.available || [])
  const [loaded, setLoaded] = useState(Boolean(start))
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const refresh = useCallback(async () => {
    setError('')

    try {
      const [mineRes, openRes] = await Promise.all([
        getMyAssignments({ status: 'all' }),
        getAvailableAssignments()
      ])

      const mine = mineRes.data.data.assignments || []
      const open = openRes.data.data.assignments || []

      setAvailable(open)
      setAssignments(mergeUnique(mine, open))
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Could not load assignments'
      )
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // A job opened, was taken, or an order moved on: load the jobs again
  useLive(refresh)

  useEffect(() => {
    if (loaded && !error) saved = { userId, assignments, available }
  }, [userId, loaded, error, assignments, available])

  const accept = useCallback(
    async assignmentId => {
      setBusyId(assignmentId)
      setError('')

      try {
        const response = await acceptAssignment(assignmentId)
        const updated = response.data.data.assignment
        setAvailable(current => current.filter(item => item.id !== assignmentId))
        setAssignments(current => {
          const without = current.filter(item => item.id !== assignmentId)
          return [updated, ...without]
        })
        return updated
      } catch (requestError) {
        setError(
          requestError.response?.data?.message ||
            requestError.message ||
            'Could not accept this job'
        )
        throw requestError
      } finally {
        setBusyId('')
      }
    },
    []
  )

  const advance = useCallback(async (assignment, nextStatus) => {
    if (!assignment?.orderId) {
      setError('Missing order on this assignment')
      return
    }

    setBusyId(assignment.id)
    setError('')

    try {
      if (nextStatus === 'out_for_delivery') {
        await startDeliveryOrder(assignment.orderId)
      } else if (nextStatus === 'delivered') {
        await completeDeliveryOrder(assignment.orderId)
      } else {
        throw new Error('Unsupported status update')
      }

      await refresh()
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Could not update delivery status'
      )
    } finally {
      setBusyId('')
    }
  }, [refresh])

  return {
    assignments,
    available,
    loaded,
    error,
    busyId,
    refresh,
    accept,
    advance
  }
}
