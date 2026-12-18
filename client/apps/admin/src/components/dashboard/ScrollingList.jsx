import { resizedImage } from '@shared/utils/image.js'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDate, getInitials } from '@shared/utils/format.js'
import { CARD_CLASS } from '../../config/dashboard.js'

const SPEED = 28 // pixels per second
const NEW_FOR_DAYS = 7
const COLUMNS = 'grid grid-cols-[minmax(0,1fr)_72px_86px] items-center gap-3 px-4'

const Row = ({ row, isNew }) => (
  <div role='row' className={`${COLUMNS} border-b border-line bg-white py-3 transition-colors hover:bg-ivory/60`}>
    <div role='cell' className='flex min-w-0 items-center gap-3'>
      {row.image ? (
        <img loading='lazy' src={resizedImage(row.image, 96)} alt='' className='size-9 shrink-0 rounded-full object-cover' />
      ) : (
        <span
          aria-hidden='true'
          className={`grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-ivory bg-ink`}
        >
          {getInitials(row.name)}
        </span>
      )}
      <div className='min-w-0'>
        <p className='flex items-center gap-1.5 text-[13px] font-semibold'>
          <span className='truncate'>{row.name}</span>
          {isNew && (
            <span className='shrink-0 rounded-full bg-ink px-1.5 py-px text-[9px] font-semibold uppercase tracking-wider text-ivory'>
              New
            </span>
          )}
        </p>
        <p className='truncate text-[12px] text-ink-soft' title={row.email}>{row.email}</p>
      </div>
    </div>

    <div role='cell' className='text-[12px]'>
      <p className='truncate font-medium capitalize'>{row.kind}</p>
      <p className={`mt-0.5 flex items-center gap-1 text-[11px] capitalize ${row.tone}`}>
        <span aria-hidden='true' className='size-1.5 rounded-full bg-current' />
        {row.status}
      </p>
    </div>

    <div role='cell' className='text-right text-[11.5px] text-ink-soft'>
      {formatDate(row.joinedAt)}
    </div>
  </div>
)

// A dashboard card with a table that scrolls by itself. It stops while the mouse
// or keyboard is on it, so the list can be read and scrolled by hand.
// fetchRows must be a stable function returning
// { id, name, email, image?, kind, status, tone, joinedAt } for each row.
const ScrollingList = ({ title, noun, manageTo, columns, fetchRows }) => {
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('loading')
  const [overflows, setOverflows] = useState(false)
  const [newSince] = useState(() => Date.now() - NEW_FOR_DAYS * 24 * 60 * 60 * 1000)
  const scrollerRef = useRef(null)
  const listRef = useRef(null)
  const paused = useRef(false)

  useEffect(() => {
    let isCurrent = true

    fetchRows()
      .then(list => {
        if (!isCurrent) return
        setItems(list)
        setStatus('ready')
      })
      .catch(() => isCurrent && setStatus('error'))

    return () => {
      isCurrent = false
    }
  }, [fetchRows])

  // Scroll only when the list is taller than the box
  useEffect(() => {
    const scroller = scrollerRef.current
    const list = listRef.current
    if (!scroller || !list) return

    const observer = new ResizeObserver(() =>
      setOverflows(list.offsetHeight > scroller.clientHeight)
    )
    observer.observe(scroller)
    observer.observe(list)
    return () => observer.disconnect()
  }, [status])

  useEffect(() => {
    if (!overflows || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const scroller = scrollerRef.current
    const list = listRef.current
    if (!scroller || !list) return

    let position = scroller.scrollTop
    let previous = performance.now()
    let frame

    const step = now => {
      const activeScroller = scrollerRef.current
      const activeList = listRef.current
      if (!activeScroller || !activeList) return

      const elapsed = Math.min(now - previous, 100) / 1000
      previous = now

      if (paused.current) {
        position = activeScroller.scrollTop
      } else {
        position += SPEED * elapsed
        // The list is repeated once, so jumping back one list length is invisible
        const length = activeList.offsetHeight
        if (length > 0 && position >= length) position -= length
        activeScroller.scrollTop = position
      }

      frame = requestAnimationFrame(step)
    }

    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [overflows])

  const rows = copy =>
    items.map(row => (
      <Row
        key={`${copy}-${row.id}`}
        row={row}
        isNew={new Date(row.joinedAt).getTime() > newSince}
      />
    ))

  return (
    // On wide screens the card takes the height of the chart beside it, so the
    // list never makes the row taller
    <section className={`dash-rise relative h-[420px] xl:h-auto xl:min-h-[400px] ${CARD_CLASS}`}>
    <div className='absolute inset-0 flex flex-col overflow-hidden'>
      <header className='flex items-start justify-between gap-4 border-b border-line px-5 py-4'>
        <div>
          <h3 className='font-display font-semibold tracking-[-0.01em]'>{title}</h3>
          <p className='mt-1 text-xs text-ink-soft'>
            {status === 'ready' ? `${items.length} ${noun} · newest first` : 'Newest first'}
          </p>
        </div>
        <Link to={manageTo} className='text-xs font-semibold text-clay transition-colors hover:text-ink'>
          Manage
        </Link>
      </header>

      <div role='table' aria-label={title} className='flex min-h-0 flex-1 flex-col'>
        <div role='row' className='sr-only'>
          <span role='columnheader'>{columns[0]}</span>
          <span role='columnheader'>{columns[1]}</span>
          <span role='columnheader'>{columns[2]}</span>
        </div>

        <div
          ref={scrollerRef}
          tabIndex={0}
          onMouseEnter={() => { paused.current = true }}
          onMouseLeave={() => { paused.current = false }}
          onFocus={() => { paused.current = true }}
          onBlur={() => { paused.current = false }}
          onTouchStart={() => { paused.current = true }}
          onTouchEnd={() => { paused.current = false }}
          className='min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]'
        >
          <div ref={listRef} role='rowgroup'>{rows('list')}</div>
          {overflows && <div aria-hidden='true'>{rows('repeat')}</div>}

          {status !== 'ready' && (
            <p role={status === 'error' ? 'alert' : 'status'} className='px-4 py-10 text-center text-sm text-ink-soft'>
              {status === 'error' ? `Unable to load ${noun}.` : `Loading ${noun}…`}
            </p>
          )}
          {status === 'ready' && items.length === 0 && (
            <p className='px-4 py-10 text-center text-sm text-ink-soft'>No {noun} yet.</p>
          )}
        </div>
      </div>
    </div>
    </section>
  )
}

export default ScrollingList
