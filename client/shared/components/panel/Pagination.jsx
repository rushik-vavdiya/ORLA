import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'

const buttonClass =
  'grid size-9 place-items-center border border-line bg-white transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line'

const Pagination = ({ firstRow, lastRow, total, page, totalPages, hasPrev, hasNext, disabled, onPrev, onNext }) => (
  <footer className='flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ivory/40 px-4 py-4 text-sm sm:px-6'>
    <p className='text-ink-soft'>
      Showing <span className='font-medium text-ink'>{firstRow}–{lastRow}</span> of{' '}
      <span className='font-medium text-ink'>{total}</span>
    </p>

    {totalPages > 1 && (
      <div className='flex items-center gap-3'>
        <span className='text-ink-soft'>
          Page {page} of {totalPages}
        </span>
        <div className='flex'>
          <button type='button' onClick={onPrev} disabled={!hasPrev || disabled} aria-label='Previous page' className={buttonClass}>
            <FiChevronLeft aria-hidden='true' className='size-4' />
          </button>
          <button type='button' onClick={onNext} disabled={!hasNext || disabled} aria-label='Next page' className={`-ml-px ${buttonClass}`}>
            <FiChevronRight aria-hidden='true' className='size-4' />
          </button>
        </div>
      </div>
    )}
  </footer>
)

export default Pagination
