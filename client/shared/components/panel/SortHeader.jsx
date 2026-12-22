import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react'
import { thClass } from './tableStyles.js'

// Column title that sorts the table when clicked. sort: { key, dir } from useRowTools.
const SortHeader = ({ label, name, sort, onSort, align = 'left', className = '' }) => {
  const active = sort.key === name
  const Icon = !active ? ChevronsUpDown : sort.dir === 'asc' ? ChevronUp : ChevronDown

  return (
    <th scope='col' aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={`${thClass} ${align === 'right' ? 'text-right' : ''} ${className}`}>
      <button type='button' onClick={() => onSort(name)} className={`inline-flex items-center gap-1 uppercase tracking-[inherit] transition-colors hover:text-ink focus-visible:text-ink ${active ? 'text-ink' : ''}`}>
        {label}
        <Icon aria-hidden='true' className={`size-3.5 ${active ? '' : 'opacity-50'}`} />
      </button>
    </th>
  )
}

export default SortHeader
