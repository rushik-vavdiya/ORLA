import { useEffect, useState } from 'react'
import { getAllProducts } from '../../features/products/redux/products.api.js'
import ProductCard from './ProductCard.jsx'
import { ProductGridSkeleton } from '../ui/Skeleton.jsx'

const SHOW_COUNT = 4

// Products you may also like: same category as the current product,
// or the newest products when there are no others in that category.
const RecommendedProducts = ({ product }) => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const categorySlug = product.categories?.[0]?.slug

  useEffect(() => {
    let active = true

    const loadProducts = async () => {
      try {
        // Ask for one extra product, because the current one is removed
        const sameCategory = categorySlug
          ? await getAllProducts(1, SHOW_COUNT + 1, { category: categorySlug })
          : null
        let list = sameCategory?.data.data.products || []
        list = list.filter(item => item._id !== product._id)

        // Not enough in this category: use the newest products instead
        if (list.length < SHOW_COUNT) {
          const newest = await getAllProducts(1, SHOW_COUNT + 1)
          const others = newest.data.data.products.filter(
            item =>
              item._id !== product._id &&
              !list.some(listed => listed._id === item._id)
          )
          list = [...list, ...others]
        }

        if (active) setProducts(list.slice(0, SHOW_COUNT))
      } catch {
        if (active) setProducts([])
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProducts()

    return () => {
      active = false
    }
  }, [product._id, categorySlug])

  if (!loading && products.length === 0) return null

  return (
    <section
      aria-labelledby='recommended-title'
      className='mt-[clamp(56px,7vw,104px)] border-t border-line pt-[clamp(40px,5vw,72px)]'
    >
      <header className='mb-8 sm:mb-10'>
        <p className='mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft'>
          You may also like
        </p>
        <h2
          id='recommended-title'
          className='font-display text-[clamp(32px,3.5vw,60px)] font-semibold leading-[1.02] tracking-[-0.035em] text-ink'
        >
          Recommended{' '}
          <em className='font-editorial text-[1.1em] font-normal italic text-clay'>
            products
          </em>
        </h2>
      </header>

      {loading ? (
        <ProductGridSkeleton
          count={SHOW_COUNT}
          label='Loading recommended products'
          className='grid grid-cols-2 gap-[clamp(12px,2vw,26px)] max-[600px]:gap-x-3 max-[600px]:gap-y-[18px] min-[901px]:grid-cols-4'
        />
      ) : (
      <div className='grid grid-cols-2 gap-[clamp(12px,2vw,26px)] max-[600px]:gap-x-3 max-[600px]:gap-y-[18px] min-[901px]:grid-cols-4'>
        {products.map(item => (
          <ProductCard
            key={item._id || item.slug}
            product={item}
            layout='grid'
            href={`/products/${item.slug}`}
          />
        ))}
      </div>
      )}
    </section>
  )
}

export default RecommendedProducts
