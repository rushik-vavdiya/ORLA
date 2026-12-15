// Rounded status label with a coloured dot
const StatusPill = ({ pill, dot, className = '', children }) => (
  <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${pill} ${className}`}>
    <span aria-hidden='true' className={`size-1.5 rounded-full ${dot}`} />
    {children}
  </span>
)

export default StatusPill
