// The shop page of a category: /collection/men/bottomwear-men/jeans-men
export const categoryLink = category => `/collection/${category.path || category.slug}`

// Finds the category a link points to: by path, slug or name.
// The last part of an old path still works after a parent was deleted.
export const findCategory = (categories, value) => {
  const text = value.toLowerCase()
  const last = text.split('/').pop()

  return (
    categories.find(category => category.path === text) ||
    categories.find(category => category.slug?.toLowerCase() === last) ||
    categories.find(category => category.name?.toLowerCase() === text)
  )
}
