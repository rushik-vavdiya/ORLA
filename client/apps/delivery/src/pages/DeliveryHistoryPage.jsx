import { Link } from 'react-router-dom'
import StatusPill from '@shared/components/panel/StatusPill.jsx'
import { thClass } from '@shared/components/panel/tableStyles.js'
import { formatDate } from '@shared/utils/format.js'
import { formatEstimatedDelivery } from '@shared/utils/delivery.js'
import { DELIVERY_BASE_PATH } from '../config/navigation.js'
import { useAssignments } from '../hooks/useAssignments.js'
import { DONE_STATUSES, STATUS_STYLES } from '../utils/deliveryStatus.js'

const DeliveryHistoryPage = () => {
  const { assignments, loaded, error } = useAssignments()
  const rows = assignments.filter(item => DONE_STATUSES.includes(item.status))

  return (
    <section className='mx-auto max-w-5xl'>
      <header className='mb-6'>
        <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Route</p>
        <h1 className='mt-2 font-display text-3xl font-semibold tracking-[-0.03em]'>Completed</h1>
        <p className='mt-2 text-sm text-ink-soft'>Deliveries you finished after accepting the job.</p>
      </header>

      {error && (
        <p role='alert' className='mb-4 border border-bad/30 bg-bad/5 px-4 py-3 text-sm text-bad'>
          {error}
        </p>
      )}

      {!loaded ? (
        <div className='h-64 animate-pulse border border-line bg-white' aria-hidden='true' />
      ) : (
        <div className='table-wrap overflow-x-auto border border-line bg-white'>
          <table className='stack-table w-full min-w-[700px] text-left text-sm'>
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
              {rows.map(item => {
                const style = STATUS_STYLES[item.status] || STATUS_STYLES.delivered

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
                        {formatDate(item.deliveredAt || item.assignedAt)}
                      </p>
                    </td>
                    <td data-label='Customer' className='px-4 py-4 sm:px-6'>
                      {item.customer.name}
                    </td>
                    <td data-label='Area' className='px-4 py-4 sm:px-6'>
                      {item.customer.city}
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
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className='px-6 py-12 text-center text-sm text-ink-soft'>
                    No completed deliveries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default DeliveryHistoryPage
