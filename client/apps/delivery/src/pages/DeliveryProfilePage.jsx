import { useSelector } from 'react-redux'
import { FiMail, FiPhone, FiTruck, FiUser } from 'react-icons/fi'
import Panel from '../components/dashboard/Panel.jsx'
import { useAssignments } from '../hooks/useAssignments.js'

const Field = ({ label, value }) => (
  <div className='border border-line bg-ivory/40 px-4 py-3'>
    <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft'>{label}</p>
    <p className='mt-1 text-sm font-medium'>{value || '—'}</p>
  </div>
)

const DeliveryProfilePage = () => {
  const user = useSelector(state => state.auth.user)
  const { assignments } = useAssignments()

  const delivered = assignments.filter(item => item.status === 'delivered').length
  const active = assignments.filter(item =>
    ['assigned', 'accepted', 'out_for_delivery'].includes(item.status)
  ).length

  return (
    <section className='mx-auto max-w-3xl'>
      <header className='mb-6'>
        <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Account</p>
        <h1 className='mt-2 font-display text-3xl font-semibold tracking-[-0.03em]'>Profile</h1>
        <p className='mt-2 text-sm text-ink-soft'>
          Your delivery partner account and route summary.
        </p>
      </header>

      <div className='grid gap-6'>
        <Panel title='Rider details'>
          <div className='flex flex-wrap items-center gap-4 border-b border-line p-5'>
            <span className='grid size-16 place-items-center rounded-full bg-ink text-xl font-semibold text-ivory'>
              {(user?.name || 'D').slice(0, 1).toUpperCase()}
            </span>
            <div>
              <p className='font-display text-xl font-semibold'>{user?.name || 'Delivery rider'}</p>
              <p className='mt-1 text-sm text-ink-soft'>{user?.email || 'No email on file'}</p>
            </div>
          </div>

          <div className='grid gap-3 p-5 sm:grid-cols-2'>
            <Field label='Full name' value={user?.name} />
            <Field label='Email' value={user?.email} />
            <Field label='Role on account' value={user?.role || 'customer'} />
            <Field label='Vehicle' value='Bike · Demo fleet' />
            <Field label='Hub' value='Surat Central' />
            <Field label='Shift' value='09:00 – 18:00' />
          </div>
        </Panel>

        <Panel title='Today at a glance'>
          <ul className='grid gap-3 p-5 sm:grid-cols-3'>
            <li className='border border-line p-4'>
              <FiTruck aria-hidden='true' className='size-4 text-clay' />
              <p className='mt-3 font-display text-2xl font-semibold tabular-nums'>{active}</p>
              <p className='mt-1 text-xs text-ink-soft'>Active stops</p>
            </li>
            <li className='border border-line p-4'>
              <FiUser aria-hidden='true' className='size-4 text-ok' />
              <p className='mt-3 font-display text-2xl font-semibold tabular-nums'>{delivered}</p>
              <p className='mt-1 text-xs text-ink-soft'>Delivered</p>
            </li>
            <li className='border border-line p-4'>
              <FiPhone aria-hidden='true' className='size-4 text-ink' />
              <p className='mt-3 font-display text-2xl font-semibold tabular-nums'>Surat</p>
              <p className='mt-1 text-xs text-ink-soft'>Coverage city</p>
            </li>
          </ul>
          <p className='flex items-center gap-2 border-t border-line px-5 py-4 text-sm text-ink-soft'>
            <FiMail aria-hidden='true' className='size-4' />
            Support: delivery@orla.demo
          </p>
        </Panel>
      </div>
    </section>
  )
}

export default DeliveryProfilePage
