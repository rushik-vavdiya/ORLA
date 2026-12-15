// Follows the server's pages until every row is loaded
export const fetchEveryPage = async (request, key) => {
  const items = []
  let page = 1
  let hasNextPage = true

  while (hasNextPage) {
    const response = await request({ page, limit: 100 })
    const data = response.data.data
    items.push(...data[key])
    hasNextPage = data.pagination.hasNextPage
    page += 1
  }

  return items
}
