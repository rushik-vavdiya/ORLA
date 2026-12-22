import { Download, X } from 'lucide-react'

// Appears above a table when rows are selected
const SelectionBar = ({ count, onClear, onExport }) =>
  count > 0 && (
    <div role='status' className='flex flex-wrap items-center justify-between gap-3 border-b border-line bg-primary-soft px-4 py-2.5 text-sm sm:px-6'>
      <p className='font-medium'>{count} selected</p>
      <div className='flex items-center gap-2'>
        {onExport && (
          <button type='button' onClick={onExport} className='inline-flex h-8 items-center gap-1.5 rounded-ui-md border border-line bg-white px-3 text-xs font-semibold transition-colors hover:border-ink'>
            <Download aria-hidden='true' className='size-3.5' />
            Export CSV
          </button>
        )}
        <button type='button' onClick={onClear} className='inline-flex h-8 items-center gap-1.5 rounded-ui-md px-3 text-xs font-semibold text-ink-soft transition-colors hover:text-ink'>
          <X aria-hidden='true' className='size-3.5' />
          Clear
        </button>
      </div>
    </div>
  )

export default SelectionBar
