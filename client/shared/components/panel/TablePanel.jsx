// Card used by the admin and seller list pages: icon, title, total count and actions.
const TablePanel = ({ icon: Icon, title, description, count, countLabel, actions, children }) => {
  const showCount = count !== undefined && count !== null

  return (
    <section className='overflow-hidden border border-line bg-white shadow-[0_1px_2px_rgba(var(--ink-rgb),0.04),0_8px_24px_-16px_rgba(var(--ink-rgb),0.12)]'>
      <header className='flex flex-wrap items-center justify-between gap-4 border-b border-line px-4 py-5 sm:px-6'>
        <div className='flex items-center gap-4'>
          <span className='grid size-11 place-items-center bg-clay/10 text-clay'>
            <Icon aria-hidden='true' className='size-5' />
          </span>
          <div>
            <h2 className='font-display text-lg font-semibold tracking-[-0.02em]'>{title}</h2>
            <p className='text-sm text-ink-soft'>{description}</p>
          </div>
        </div>

        {(showCount || actions) && (
          // On phones the count and the button stack, each using the full width
          <div className='flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center [&>a]:justify-center [&>button]:justify-center'>
            {showCount && (
              <div className='flex flex-row-reverse items-center justify-between border border-line bg-ivory px-4 py-3 sm:block sm:py-2 sm:text-right'>
                <p className='font-display text-xl font-semibold leading-none'>{count}</p>
                <p className='text-[10px] sm:mt-1 font-semibold uppercase tracking-[0.14em] text-ink-soft'>
                  {countLabel}
                </p>
              </div>
            )}
            {actions}
          </div>
        )}
      </header>
      {children}
    </section>
  )
}

export default TablePanel
