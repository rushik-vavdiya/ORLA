import Category from './category.model.js'
import { joinSlugPath } from '../../utils/slug.js'

export const refreshPaths = async () => {
  const categories = await Category.find().select('slug parent path').lean()
  const byId = new Map(
    categories.map(category => [String(category._id), category])
  )

  for (const category of categories) {
    const slugs = []
    let current = category

    while (current && !slugs.includes(current.slug)) {
      slugs.unshift(current.slug)
      current = byId.get(String(current.parent))
    }

    const path = joinSlugPath(slugs)

    if (path !== category.path) {
      await Category.updateOne({ _id: category._id }, { path })
    }
  }
}
