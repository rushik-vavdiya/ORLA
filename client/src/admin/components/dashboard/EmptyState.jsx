import { FiInbox } from 'react-icons/fi'

const EmptyState = ({ message }) => (
  <div className='grid place-items-center gap-3 py-16 text-center'>
    <span className='grid size-12 place-items-center rounded-full bg-stone/60 text-ink-soft'>
      <FiInbox aria-hidden='true' className='size-5' />
    </span>
    <p className='text-sm text-ink-soft'>{message}</p>
  </div>
)

export default EmptyState
