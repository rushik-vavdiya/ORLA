import { Link } from 'react-router-dom'
import { DELIVERY_BASE_PATH } from '../config/navigation.js'

const DeliveryComingSoonPage = () => (
  <div className='mx-auto grid max-w-lg place-items-center py-24 text-center'>
    <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Delivery</p>
    <h1 className='mt-3 font-display text-3xl font-semibold tracking-[-0.03em]'>Coming soon</h1>
    <p className='mt-3 text-sm text-ink-soft'>This section is not ready in the demo panel yet.</p>
    <Link
      to={DELIVERY_BASE_PATH}
      className='mt-8 inline-flex min-h-11 items-center bg-ink px-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-clay'
    >
      Back to dashboard
    </Link>
  </div>
)

export default DeliveryComingSoonPage
