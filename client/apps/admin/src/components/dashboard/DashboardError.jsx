import { FiAlertCircle } from 'react-icons/fi'

const DashboardError = ({ message, onRetry }) => (
  <div
    role='alert'
    className='mt-6 flex flex-wrap items-center justify-between gap-3 border border-bad/25 bg-bad/5 px-4 py-3 text-sm text-bad'
  >
    <p className='flex items-center gap-2'>
      <FiAlertCircle aria-hidden='true' className='size-4 shrink-0' />
      {message}
    </p>
    <button
      type='button'
      onClick={onRetry}
      className='border border-bad/30 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-bad hover:text-white'
    >
      Try again
    </button>
  </div>
)

export default DashboardError
