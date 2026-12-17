import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import {
  FiCamera,
  FiCheckCircle,
  FiClipboard,
  FiRefreshCw,
  FiTruck,
  FiZap
} from 'react-icons/fi'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate } from '@shared/utils/format.js'
import { formatEstimatedDelivery } from '@shared/utils/delivery.js'
import { formatPaise as formatPrice } from '@shared/utils/formatPrice.js'
import Panel, { PanelLink } from '../components/dashboard/Panel.jsx'
import { DELIVERY_BASE_PATH } from '../config/navigation.js'
import { useAssignments } from '../hooks/useAssignments.js'
import { ACTIVE_STATUSES, STATUS_STYLES } from '../utils/deliveryStatus.js'

const StatCard = ({ icon: Icon, label, value, tone, to }) => (
  <Link
    to={to}
    className='group border border-line bg-white p-5 transition-colors hover:border-ink'
  >
    <span className={`grid size-10 place-items-center rounded-full ${tone}`}>
      <Icon aria-hidden='true' className='size-4' />
    </span>
    <p className='mt-5 font-display text-3xl font-semibold tabular-nums'>{value}</p>
    <p className='mt-2 text-xs text-ink-soft'>{label}</p>
  </Link>
)

const DeliveryDashboardPage = () => {
  const user = useSelector(state => state.auth.user)
  const { assignments, available, loaded, refresh, error } = useAssignments()

  const assigned = assignments.filter(
    item => item.status === 'assigned' || item.status === 'accepted'
  ).length
  const outForDelivery = assignments.filter(item => item.status === 'out_for_delivery').length
  const deliveredToday = assignments.filter(item => item.status === 'delivered').length
  const active = assignments.filter(item => ACTIVE_STATUSES.includes(item.status))

  return (
    <section className='mx-auto max-w-[1400px]'>
      <header className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>
            Delivery overview
          </p>
          <h1 className='mt-2 font-display text-3xl font-semibold tracking-[-0.03em]'>
            Welcome back, {user?.name || 'rider'}
          </h1>
          <p className='mt-2 text-sm text-ink-soft'>
            Open jobs match the seller&apos;s city, state and country exactly. First partner to accept,
            then scan and ship.
          </p>
        </div>

        <div className='flex flex-wrap gap-2'>
          <Link
            to={`${DELIVERY_BASE_PATH}/scan`}
            className='inline-flex h-10 items-center gap-2 bg-ink px-4 text-xs font-semibold tracking-wide text-ivory transition-colors hover:bg-clay'
          >
            <FiCamera aria-hidden='true' className='size-4' />
            Scan label
          </Link>
          <button
            type='button'
            onClick={refresh}
            className='inline-flex h-10 items-center gap-2 border border-line bg-white px-4 text-xs font-semibold tracking-wide transition-colors hover:border-ink'
          >
            <FiRefreshCw aria-hidden='true' className='size-4' />
            Refresh
          </button>
        </div>
      </header>

      {error && (
        <p role='alert' className='mt-4 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      {!loaded ? (
        <div className='mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4' aria-hidden='true'>
          {[0, 1, 2, 3].map(item => (
            <div key={item} className='h-36 animate-pulse border border-line bg-white' />
          ))}
        </div>
      ) : (
        <>
          <div className='mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
            <StatCard
              icon={FiZap}
              label='Open nearby'
              value={available.length}
              tone='bg-clay/10 text-clay'
              to={`${DELIVERY_BASE_PATH}/assignments`}
            />
            <StatCard
              icon={FiClipboard}
              label='Accepted by you'
              value={assigned}
              tone='bg-warn/10 text-warn'
              to={`${DELIVERY_BASE_PATH}/assignments`}
            />
            <StatCard
              icon={FiTruck}
              label='Out for delivery'
              value={outForDelivery}
              tone='bg-ink/10 text-ink'
              to={`${DELIVERY_BASE_PATH}/out-for-delivery`}
            />
            <StatCard
              icon={FiCheckCircle}
              label='Delivered'
              value={deliveredToday}
              tone='bg-ok/10 text-ok'
              to={`${DELIVERY_BASE_PATH}/history`}
            />
          </div>

          <div className='mt-6'>
            <Panel
              title='Active route'
              subtitle='Jobs you already accepted'
              action={<PanelLink to={`${DELIVERY_BASE_PATH}/assignments`}>View all</PanelLink>}
            >
              <div className='table-wrap overflow-x-auto'>
                <table className='stack-table w-full min-w-[720px] text-left text-sm'>
                  <thead className='border-b border-line bg-ivory/70'>
                    <tr>
                      <th className={thClass}>Order</th>
                      <th className={thClass}>Customer</th>
                      <th className={thClass}>Area</th>
                      <th className={thClass}>Est. delivery</th>
                      <th className={thClass}>Status</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-line'>
                    {active.slice(0, 5).map(item => {
                      const style = STATUS_STYLES[item.status] || STATUS_STYLES.assigned

                      return (
                        <tr key={item.id} className='transition-colors hover:bg-ivory/60'>
                          <td data-label='Order' className='px-4 py-4 sm:px-6'>
                            <Link
                              to={`${DELIVERY_BASE_PATH}/assignments/${item.id}`}
                              className='font-medium hover:text-clay hover:underline'
                            >
                              {item.orderNumber}
                            </Link>
                            <p className='text-[13px] text-ink-soft'>
                              Accepted {formatDate(item.assignedAt)}
                            </p>
                          </td>
                          <td data-label='Customer' className='px-4 py-4 sm:px-6'>
                            {item.customer.name}
                          </td>
                          <td data-label='Area' className='px-4 py-4 sm:px-6'>
                            {item.customer.city}, {item.customer.postalCode}
                          </td>
                          <td data-label='Est. delivery' className='px-4 py-4 sm:px-6'>
                            {formatEstimatedDelivery(item)}
                          </td>
                          <td data-label='Status' className='px-4 py-4 sm:px-6'>
                            <StatusPill {...style}>{style.label}</StatusPill>
                          </td>
                        </tr>
                      )
                    })}
                    {active.length === 0 && (
                      <tr>
                        <td colSpan={5} className='px-6 py-12 text-center text-sm text-ink-soft'>
                          No accepted deliveries yet. Grab an open job from Assignments.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>

          <p className='mt-4 text-xs text-ink-soft'>
            COD on your route:{' '}
            <span className='font-semibold text-ink'>
              {formatPrice(active.reduce((sum, item) => sum + (item.codPaise || 0), 0))}
            </span>
          </p>
        </>
      )}
    </section>
  )
}

export default DeliveryDashboardPage
