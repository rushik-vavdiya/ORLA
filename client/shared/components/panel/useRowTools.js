import { useMemo, useState } from 'react'

// Sorting and row selection for the rows shown on one page of a table.
// getters: { columnKey: row => sortableValue }
// The server returns the list a page at a time, so sorting orders the rows on screen.
export const useRowTools = (rows, getters, getId = row => row._id) => {
  const [sort, setSort] = useState({ key: null, dir: 'asc' })
  // Identifies the rows on screen, so a new page or filter starts with nothing selected
  const signature = rows.map(getId).join('|')
  const [picked, setPicked] = useState({ signature, ids: new Set() })
  const selected = picked.signature === signature ? picked.ids : new Set()

  const sorted = useMemo(() => {
    const get = getters[sort.key]
    if (!get) return rows
    const factor = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const x = get(a)
      const y = get(b)
      if (typeof x === 'string' || typeof y === 'string') return String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }) * factor
      return ((x ?? 0) - (y ?? 0)) * factor
    })
  }, [rows, getters, sort])

  // asc, then desc, then back to the original order
  const toggleSort = key =>
    setSort(current => {
      if (current.key !== key) return { key, dir: 'asc' }
      return current.dir === 'asc' ? { key, dir: 'desc' } : { key: null, dir: 'asc' }
    })

  const update = ids => setPicked({ signature, ids })
  const toggle = id => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    update(next)
  }
  const allSelected = rows.length > 0 && rows.every(row => selected.has(getId(row)))
  const toggleAll = () => update(allSelected ? new Set() : new Set(rows.map(getId)))
  const clear = () => update(new Set())

  return { sorted, sort, toggleSort, selected, toggle, toggleAll, allSelected, clear }
}
