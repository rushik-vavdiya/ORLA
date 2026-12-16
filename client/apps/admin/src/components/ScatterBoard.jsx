import { useEffect, useState } from 'react'

// Where each column starts, so the cards never line up in rows
const COLUMN_STARTS = ['pt-0', 'pt-16', 'pt-6', 'pt-24', 'pt-10']

// Each card leans and sits a little differently, like notes on a board
const POSITIONS = [
  'md:-rotate-2',
  'md:rotate-1 md:ml-4',
  'md:-rotate-1 md:mr-4',
  'md:rotate-2',
  'md:ml-6',
  'md:rotate-1 md:mr-6',
  'md:-rotate-1'
]

// sizes: [screen width, number of columns], widest first. Smaller screens get 1.
const useColumnCount = sizes => {
  const [width, setWidth] = useState(window.innerWidth)

  useEffect(() => {
    const update = () => setWidth(window.innerWidth)
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  return sizes.find(([minWidth]) => width >= minWidth)?.[1] || 1
}

// Spreads items over columns. children(item, position) draws one card.
const ScatterBoard = ({ items, sizes, children }) => {
  const count = useColumnCount(sizes)

  if (!items.length) return null

  // Dealt out left to right, so the first items are along the top
  const columns = Array.from({ length: count }, (_, column) =>
    items
      .map((item, index) => ({ item, index }))
      .filter(entry => entry.index % count === column)
  )

  return (
    <div className='flex items-start gap-5 overflow-hidden bg-ivory/60 px-4 py-8 sm:px-6'>
      {columns.map((entries, column) => (
        <div key={column} className={`flex min-w-0 flex-1 flex-col gap-8 ${count > 1 ? COLUMN_STARTS[column] : ''}`}>
          {entries.map(({ item, index }) => children(item, POSITIONS[index % POSITIONS.length]))}
        </div>
      ))}
    </div>
  )
}

export default ScatterBoard
