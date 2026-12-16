// Keeps the rows where any of the chosen texts contains the search.
// getTexts(row) returns the texts to look in.
const filterRows = (rows, search, getTexts) => {
  const wanted = search.trim().toLowerCase()
  if (!wanted) return rows

  return rows.filter(row =>
    getTexts(row).some(text => String(text || '').toLowerCase().includes(wanted))
  )
}

export default filterRows
