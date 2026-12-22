import { useEffect, useState } from 'react'
import { getAllProducts } from '@shared/api/products.api.js'

// The newest published product, for the small "just in" card. null until loaded or on error.
export const useHeroProduct = () => {
  const [product, setProduct] = useState(null)

  useEffect(() => {
    let current = true
    getAllProducts(1, 1, { sortBy: 'publishedAt', order: 'desc' })
      .then(res => { if (current) setProduct(res.data?.data?.products?.[0] || null) })
      .catch(() => {})
    return () => { current = false }
  }, [])

  return product
}
