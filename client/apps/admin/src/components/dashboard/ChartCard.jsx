import { CARD_CLASS } from '../../config/dashboard.js'

// The white box around each graph. index staggers the entrance.
const ChartCard = ({ title, subtitle, aside, index = 0, className = '', children }) => (
  <section
    className={`dash-rise ${CARD_CLASS} ${className}`}
    style={{ '--delay': `${index * 90}ms` }}
  >
    <header className='flex items-start justify-between gap-4 border-b border-line px-5 py-4'>
      <div>
        <h3 className='font-display font-semibold tracking-[-0.01em]'>{title}</h3>
        {subtitle && <p className='mt-1 text-xs text-ink-soft'>{subtitle}</p>}
      </div>
      {aside}
    </header>
    <div className='p-5'>{children}</div>
  </section>
)

export default ChartCard
