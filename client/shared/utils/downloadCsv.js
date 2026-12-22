// Save rows as a CSV file. rows: array of arrays (first one is the header).
export const downloadCsv = (filename, rows) => {
  // Quote every cell; a leading = + - @ is prefixed so spreadsheets do not run it as a formula
  const cell = value => {
    let text = String(value ?? '')
    if (/^[=+\-@]/.test(text)) text = `'${text}`
    return `"${text.replace(/"/g, '""')}"`
  }
  const blob = new Blob([`\uFEFF${rows.map(row => row.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
