import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getAllCategoriesThunk } from '@shared/redux/thunks/category.thunk.js'

// Top-level categories (path without a slash) with their direct children, from the store.
export const useCategoryTree = () => {
  const dispatch = useDispatch()
  const categories = useSelector(state => state.category.categories)

  useEffect(() => {
    if (!categories.length) dispatch(getAllCategoriesThunk())
  }, [categories.length, dispatch])

  return useMemo(() => {
    const rank = c => (/women|woman/i.test(c.name) ? 0 : /\bmen\b/i.test(c.name) ? 1 : 2)
    const top = categories.filter(c => c.path && !c.path.includes('/')).sort((a, b) => rank(a) - rank(b))
    return top.map(parent => ({
      ...parent,
      children: categories.filter(c => c.path?.startsWith(`${parent.path}/`) && c.path.split('/').length === 2)
    }))
  }, [categories])
}
