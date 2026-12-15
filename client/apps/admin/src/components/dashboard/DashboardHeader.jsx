import { FiDownload, FiRefreshCw } from 'react-icons/fi'

const buttonClass =
  'inline-flex h-10 items-center gap-2 border border-line bg-white px-4 text-xs font-semibold tracking-wide transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50'

const DashboardHeader = ({ label, loading, canExport, onRefresh, onExport }) => (
  <header className='flex flex-wrap items-end justify-between gap-4'>
    <div>
      <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-clay'>Overview</p>
      <h1 className='mt-2 font-display text-3xl font-semibold tracking-[-0.03em]'>Dashboard</h1>
      <p className='mt-2 text-sm text-ink-soft'>
        How ORLA is doing · <span className='font-medium text-ink'>{label}</span>
      </p>
    </div>

    <div className='flex gap-2'>
      <button type='button' onClick={onRefresh} disabled={loading} className={buttonClass}>
        <FiRefreshCw aria-hidden='true' className={`size-4 ${loading ? 'animate-spin' : ''}`} />
        Refresh
      </button>
      <button type='button' onClick={onExport} disabled={!canExport} className={buttonClass}>
        <FiDownload aria-hidden='true' className='size-4' />
        Export CSV
      </button>
    </div>
  </header>
)

export default DashboardHeader
