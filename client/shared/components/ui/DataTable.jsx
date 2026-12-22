import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { cn } from '../../utils/cn.js'
import Checkbox from './Checkbox.jsx'
import Skeleton from './Skeleton.jsx'
import EmptyState from './EmptyState.jsx'
import ErrorState from './ErrorState.jsx'

// columns: [{ key, header, render?(row), sortable?, align?, className? }]
// Optional: selectable + selected/onSelectedChange (array of row ids), rowActions(row) => node,
// loading, error/onRetry, empty={{ title, description, action }}. Sorting is local.
const DataTable = ({
  columns, rows = [], rowKey = 'id', loading = false, error, onRetry, empty,
  selectable = false, selected = [], onSelectedChange, rowActions, onRowClick, className
}) => {
  const [sort, setSort] = useState({ key: null, dir: 'asc' })

  const sorted = useMemo(() => {
    if (!sort.key) return rows
    const factor = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const [x, y] = [a[sort.key], b[sort.key]]
      if (x == null) return 1
      if (y == null) return -1
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * factor
    })
  }, [rows, sort])

  const toggleSort = key => setSort(s => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
  const ids = sorted.map(r => r[rowKey])
  const allOn = ids.length > 0 && ids.every(id => selected.includes(id))
  const toggleAll = () => onSelectedChange?.(allOn ? [] : ids)
  const toggleOne = id => onSelectedChange?.(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])
  const span = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)
  const pad = 'px-4 py-3'

  if (error) return <div className='rounded-ui-lg border border-border bg-surface'><ErrorState description={typeof error === 'string' ? error : undefined} onRetry={onRetry} /></div>

  return (
    <div className={cn('overflow-hidden rounded-ui-lg border border-border bg-surface', className)}>
      <div className='max-h-[70vh] overflow-auto'>
        <table className='w-full border-collapse text-sm'>
          <thead className='sticky top-0 z-10 bg-surface-2 text-left text-xs uppercase tracking-wide text-fg-muted shadow-[0_1px_0_var(--border)]'>
            <tr>
              {selectable && <th className={cn(pad, 'w-10')}><Checkbox aria-label='Select all rows' checked={allOn} indeterminate={!allOn && selected.length > 0} onChange={toggleAll} /></th>}
              {columns.map(col => (
                <th key={col.key} scope='col' aria-sort={sort.key === col.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined} className={cn(pad, 'font-medium', col.align === 'right' && 'text-right', col.className)}>
                  {col.sortable ? (
                    <button type='button' onClick={() => toggleSort(col.key)} className='focus-ring inline-flex items-center gap-1 rounded uppercase tracking-wide hover:text-fg'>
                      {col.header}
                      {sort.key === col.key ? (sort.dir === 'asc' ? <ArrowUp aria-hidden='true' className='size-3.5' /> : <ArrowDown aria-hidden='true' className='size-3.5' />) : <ChevronsUpDown aria-hidden='true' className='size-3.5 opacity-50' />}
                    </button>
                  ) : col.header}
                </th>
              ))}
              {rowActions && <th scope='col' className={cn(pad, 'w-12')}><span className='sr-only'>Actions</span></th>}
            </tr>
          </thead>
          <tbody className='divide-y divide-border'>
            {loading
              ? Array.from({ length: 6 }, (_, i) => (
                  <tr key={i}>{Array.from({ length: span }, (_, c) => <td key={c} className={pad}><Skeleton className='h-4 w-full max-w-40' /></td>)}</tr>
                ))
              : sorted.map(row => {
                  const id = row[rowKey]
                  const on = selected.includes(id)
                  return (
                    <tr key={id} onClick={onRowClick ? () => onRowClick(row) : undefined} className={cn('transition-ui hover:bg-surface-2', on && 'bg-primary-soft', onRowClick && 'cursor-pointer')}>
                      {selectable && <td className={pad} onClick={e => e.stopPropagation()}><Checkbox aria-label='Select row' checked={on} onChange={() => toggleOne(id)} /></td>}
                      {columns.map(col => <td key={col.key} className={cn(pad, 'text-fg', col.align === 'right' && 'text-right tabular-nums', col.className)}>{col.render ? col.render(row) : row[col.key]}</td>)}
                      {rowActions && <td className={cn(pad, 'text-right')} onClick={e => e.stopPropagation()}>{rowActions(row)}</td>}
                    </tr>
                  )
                })}
          </tbody>
        </table>
      </div>
      {!loading && rows.length === 0 && <EmptyState title={empty?.title || 'Nothing to show'} description={empty?.description} action={empty?.action} />}
    </div>
  )
}

export default DataTable
