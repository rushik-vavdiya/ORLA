const idOf = value => (value ? String(value) : '')

export const childrenOf = (categories, parentId) =>
  categories.filter(category => idOf(category.parent) === parentId)

// The category and its parents, top-level first: Women › Footwear › Heels
export const pathTo = (categories, category) => {
  const path = []
  let current = category
  while (current && !path.includes(current)) {
    path.unshift(current)
    const parentId = idOf(current.parent)
    current = categories.find(item => idOf(item._id) === parentId)
  }
  return path
}

// The deepest of a product's saved categories decides what is selected
export const selectedPath = (categories, ids) =>
  categories
    .filter(category => ids.includes(category._id))
    .map(category => pathTo(categories, category))
    .sort((a, b) => b.length - a.length)[0] || []

// What to save: the department and the last category, or null until the last
// level has been chosen
export const finalCategoryIds = (categories, ids) => {
  const path = selectedPath(categories, ids)
  const last = path.at(-1)
  if (!last || childrenOf(categories, last._id).length > 0) return null
  return [...new Set([path[0]._id, last._id])]
}
