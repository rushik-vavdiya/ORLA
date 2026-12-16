import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate } from 'react-router-dom'
import Loader from '@shared/components/common/Loader.jsx'
import { getMyDeliveryProfile } from '@shared/api/delivery.api.js'
import { refreshThunk } from '@shared/redux/thunks/auth.thunk.js'

// Only approved delivery partners may use this panel. If admin already
// approved you but the access token is still old, we refresh the session.
const DeliveryRoute = ({ children }) => {
  const dispatch = useDispatch()
  const { initialized, user } = useSelector(state => state.auth)
  const [checking, setChecking] = useState(true)
  const [status, setStatus] = useState(null) // pending | rejected | suspended | none

  useEffect(() => {
    let active = true

    const openIfApproved = async () => {
      if (!initialized) return

      if (!user) {
        if (active) setChecking(false)
        return
      }

      if (user.role === 'delivery') {
        if (active) {
          setStatus('ready')
          setChecking(false)
        }
        return
      }

      try {
        const response = await getMyDeliveryProfile()
        const delivery = response.data.data.delivery

        if (!active) return

        if (delivery?.approvalStatus === 'approved') {
          // Role in DB is delivery; force-refresh JWT so the panel unlocks
          const result = await dispatch(refreshThunk({ force: true }))
          if (!active) return

          if (refreshThunk.fulfilled.match(result) && result.payload?.user?.role === 'delivery') {
            setStatus('ready')
          } else {
            setStatus('relogin')
          }
        } else if (delivery?.approvalStatus) {
          setStatus(delivery.approvalStatus)
        } else {
          setStatus('none')
        }
      } catch {
        if (active) setStatus('none')
      } finally {
        if (active) setChecking(false)
      }
    }

    openIfApproved()

    return () => {
      active = false
    }
  }, [dispatch, initialized, user])

  if (!initialized || checking) {
    return (
      <main className='grid min-h-screen place-items-center bg-ivory'>
        <Loader label='Checking delivery access…' />
      </main>
    )
  }

  if (!user) return <Navigate to='/login' replace />

  if (user.role === 'delivery' || status === 'ready') return children

  const copy = {
    pending: {
      title: 'Application under review',
      text: 'Your delivery application is pending. An admin must approve it before you can open this panel.'
    },
    rejected: {
      title: 'Application not approved',
      text: 'Your last application was rejected. You can update and apply again.'
    },
    suspended: {
      title: 'Access suspended',
      text: 'Your delivery access is paused. Contact support for help.'
    },
    relogin: {
      title: 'Sign in again',
      text: 'You are approved. Sign out and sign back in once so your session picks up the delivery role.'
    },
    none: {
      title: 'Delivery access required',
      text: 'This panel is for approved delivery partners. Apply first, then wait for admin approval.'
    }
  }[status] || {
    title: 'Delivery access required',
    text: 'This panel is for approved delivery partners.'
  }

  return (
    <main className='grid min-h-screen place-items-center bg-ivory px-4'>
      <div className='max-w-md border border-line bg-white p-8 text-center'>
        <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Delivery</p>
        <h1 className='mt-3 font-display text-2xl font-semibold tracking-[-0.02em]'>
          {copy.title}
        </h1>
        <p className='mt-3 text-sm leading-relaxed text-ink-soft'>{copy.text}</p>
        <div className='mt-6 flex flex-wrap justify-center gap-3'>
          {(status === 'none' || status === 'rejected') && (
            <Link
              to='/become-a-delivery-partner'
              className='inline-flex min-h-11 items-center bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'
            >
              {status === 'rejected' ? 'Apply again' : 'Apply now'}
            </Link>
          )}
          {status === 'pending' && (
            <Link
              to='/become-a-delivery-partner'
              className='inline-flex min-h-11 items-center bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'
            >
              View application
            </Link>
          )}
          {status === 'relogin' && (
            <Link
              to='/login'
              className='inline-flex min-h-11 items-center bg-ink px-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'
            >
              Go to login
            </Link>
          )}
          <Link
            to='/'
            className='inline-flex min-h-11 items-center border border-line px-5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-ink'
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  )
}

export default DeliveryRoute
