import { useState } from 'react'

// Pages a list that is already loaded in full. Lists paged by the server
// (sellers, customers, orders, products) do not need this.
const usePagedRows = (rows, pageSize = 10) => {
  const [wantedPage, setPage] = useState(1)

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  // Stay on a real page when rows are removed
  const page = Math.min(wantedPage, totalPages)
  const start = (page - 1) * pageSize
  const end = Math.min(start + pageSize, rows.length)

  return {
    pageRows: rows.slice(start, end),
    isOnPage: index => index >= start && index < end,
    setPage,
    // Spread onto <Pagination />
    pagination: {
      firstRow: start + 1,
      lastRow: end,
      total: rows.length,
      page,
      totalPages,
      hasPrev: page > 1,
      hasNext: page < totalPages,
      onPrev: () => setPage(page - 1),
      onNext: () => setPage(page + 1)
    }
  }
}

export default usePagedRows
