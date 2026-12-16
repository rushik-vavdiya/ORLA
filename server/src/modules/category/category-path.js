import Category from './category.model.js'

// A category's path is the slugs from the top category down to itself:
// "men/jeans/cotton-jeans"

// Writes the right path on every category. Call it after any change to the tree.
export const refreshPaths = async () => {
  const categories = await Category.find().select('slug parent path').lean()
  const byId = new Map(categories.map(category => [String(category._id), category]))

  for (const category of categories) {
    const slugs = []
    let current = category

    // Walk up: this category, then its parent, then the parent's parent...
    while (current && !slugs.includes(current.slug)) {
      slugs.unshift(current.slug) // add in front
      current = byId.get(String(current.parent))
    }

    const path = slugs.join('/')

    if (path !== category.path) {
      await Category.updateOne({ _id: category._id }, { path })
    }
  }
}
