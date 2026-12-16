// A spinner with a short label, used wherever something is still on its way
const Loader = ({ label = 'Loading…', className = 'py-16' }) => (
  <div role='status' className={`flex flex-col items-center justify-center gap-3 text-sm text-ink-soft ${className}`}>
    <span aria-hidden='true' className='size-7 animate-spin rounded-full border-2 border-line border-t-clay motion-reduce:animate-none' />
    <span>{label}</span>
  </div>
)

export default Loader
